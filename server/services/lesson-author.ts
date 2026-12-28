import { GoogleGenAI } from '@google/genai';
import type { FullLessonRecord, LexiconEntryRecord } from '../../src/contracts/ecosystem.ts';
import type { CefrLevel, UnitPedagogyPack } from '../../src/contracts/models.ts';
import { getFullLessonFromDb, saveGeneratedLessonToDb } from '../db/ecosystem-db.ts';
import { logApiUsage } from '../db/media-db.ts';
import { assertWithinAiBudget, estimateGeminiTextCostUsd } from './budget-guard.ts';
import { runWithJobLock } from './reliability.ts';

const LOCALIZED_SCHEMA = {
  type: 'object',
  properties: {
    ru: { type: 'string' },
    uk: { type: 'string' },
    en: { type: 'string' },
  },
  required: ['ru', 'uk', 'en'],
};

const GENERATED_LESSON_SCHEMA = {
  type: 'object',
  properties: {
    grammarTitle: LOCALIZED_SCHEMA,
    grammarRule: LOCALIZED_SCHEMA,
    grammarExamples: { type: 'array', items: { type: 'string' } },
    contrasts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          wrong: { type: 'string' },
          right: { type: 'string' },
          note: LOCALIZED_SCHEMA,
        },
        required: ['wrong', 'right', 'note'],
      },
    },
    vocabItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          english: { type: 'string' },
          translationRu: { type: 'string' },
          translationUk: { type: 'string' },
          ipa: { type: 'string' },
          pos: {
            type: 'string',
            enum: ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'phrase', 'other'],
          },
          exampleEn: { type: 'string' },
          exampleRu: { type: 'string' },
          exampleUk: { type: 'string' },
          collocations: { type: 'array', items: { type: 'string' } },
          synonyms: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'english',
          'translationRu',
          'translationUk',
          'ipa',
          'pos',
          'exampleEn',
          'exampleRu',
          'exampleUk',
        ],
      },
    },
    grammarChecks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          prompt: LOCALIZED_SCHEMA,
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'integer' },
          explanation: LOCALIZED_SCHEMA,
        },
        required: ['id', 'prompt', 'options', 'correctIndex', 'explanation'],
      },
    },
    clozeItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          before: { type: 'string' },
          after: { type: 'string' },
          answer: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          translation: LOCALIZED_SCHEMA,
          explanation: LOCALIZED_SCHEMA,
        },
        required: ['id', 'before', 'after', 'answer', 'options', 'translation', 'explanation'],
      },
    },
    errorFixes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          brokenSentence: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'integer' },
          explanation: LOCALIZED_SCHEMA,
        },
        required: ['id', 'brokenSentence', 'options', 'correctIndex', 'explanation'],
      },
    },
    reading: {
      type: 'object',
      properties: {
        title: LOCALIZED_SCHEMA,
        passageEn: { type: 'string' },
        question: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            prompt: LOCALIZED_SCHEMA,
            options: { type: 'array', items: { type: 'string' } },
            correctIndex: { type: 'integer' },
            explanation: LOCALIZED_SCHEMA,
          },
          required: ['id', 'prompt', 'options', 'correctIndex', 'explanation'],
        },
      },
      required: ['title', 'passageEn', 'question'],
    },
    buildSentence: { type: 'string' },
    speakingTarget: { type: 'string' },
    speakingPrompt: LOCALIZED_SCHEMA,
    writingPrompt: LOCALIZED_SCHEMA,
    writingAnswer: { type: 'string' },
  },
  required: [
    'grammarTitle',
    'grammarRule',
    'grammarExamples',
    'contrasts',
    'vocabItems',
    'grammarChecks',
    'clozeItems',
    'errorFixes',
    'reading',
    'buildSentence',
    'speakingTarget',
    'speakingPrompt',
    'writingPrompt',
    'writingAnswer',
  ],
};

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function generateAndPersistLesson(lessonId: string): Promise<FullLessonRecord> {
  const existing = getFullLessonFromDb(lessonId);
  if (!existing) {
    throw new Error('Lesson not found in database.');
  }
  if (existing.pedagogy && (existing.status === 'authored' || existing.status === 'generated')) {
    return existing;
  }

  return runWithJobLock(`lesson-author:${lessonId}`, async () => {
    const freshExisting = getFullLessonFromDb(lessonId);
    if (freshExisting?.pedagogy && (freshExisting.status === 'authored' || freshExisting.status === 'generated')) {
      return freshExisting;
    }

    const ai = getAiClient();
    if (!ai) {
      throw new Error('Lesson authoring service requires GEMINI_API_KEY in Settings > Secrets.');
    }
    assertWithinAiBudget('lesson_author');

    const targetCefr: CefrLevel = existing.levelCode === 'A0' ? 'A1' : existing.levelCode;
    const levelLabel = existing.levelCode === 'A0' ? 'Pre-A1 (absolute beginner)' : existing.levelCode;

    const prompt = `Author one complete, genuinely rigorous, non-generic English lesson for level ${levelLabel}.
Lesson Title (EN): "${existing.title.en}"
Lesson Title (RU): "${existing.title.ru}"
Archetype: ${existing.archetype}
Grammar Focus: "${existing.grammarTitle.en}"
Can-Do Objective: "${existing.objective.en}"

Rules:
- ALL 4 vocabulary items MUST strictly match level ${targetCefr} (never put A1 words in C1/C2 lessons!).
- Include British RP IPA wrapped in forward slashes like /ˈwɜːd/.
- Write 2 sharp "wrong vs right" contrast pairs with clear RU/UK/EN explanations.
- Write 2 multiple-choice grammar/usage questions (4 options each, correctIndex 0-3).
- Write 2 contextual cloze gap-fill items (4 options, answer must match one option verbatim).
- Write 1 realistic error-spotting item.
- Write 1 authentic short reading passage (3-4 sentences matching exact ${levelLabel} sophistication!) with 1 comprehension question.
- Provide a natural buildSentence (5-10 words), speakingTarget, speakingPrompt, writingPrompt, and short writingAnswer (1-3 words or exact key phrase).`;

    const systemInstruction =
      'You are a world-class applied linguist, CEFR assessor, and curriculum designer producing accurate trilingual (RU/UK/EN) English lessons. Return strictly valid JSON matching the schema.';
    const start = Date.now();
    let rawJson: string | undefined;
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GENERATED_LESSON_SCHEMA,
        },
      });

      rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        throw new Error('Lesson generator returned an empty payload.');
      }
      logApiUsage({
        service: 'lesson_author',
        provider: 'gemini',
        operation: `lesson_${lessonId}`,
        model: 'gemini-helium',
        units: systemInstruction.length + prompt.length + rawJson.length,
        estimatedCostUsd: estimateGeminiTextCostUsd(systemInstruction.length + prompt.length, rawJson.length, 0.004),
        status: 'ok',
        latencyMs: Date.now() - start,
      });
    } catch (err) {
      logApiUsage({
        service: 'lesson_author',
        provider: 'gemini',
        operation: `lesson_${lessonId}`,
        model: 'gemini-helium',
        units: prompt.length,
        estimatedCostUsd: 0,
        status: 'error',
        latencyMs: Date.now() - start,
      });
      throw err;
    }

    const parsed = JSON.parse(rawJson);

  const vocabItems: LexiconEntryRecord[] = (Array.isArray(parsed.vocabItems) ? parsed.vocabItems : [])
    .slice(0, 4)
    .map((v: Record<string, unknown>, idx: number) => ({
      id: `gen_${lessonId}_v${idx + 1}`,
      english: String(v.english ?? '').trim(),
      translationRu: String(v.translationRu ?? '').trim(),
      translationUk: String(v.translationUk ?? '').trim(),
      ipa: String(v.ipa ?? '').trim(),
      cefr: targetCefr,
      kind: String(v.english ?? '').includes(' ') ? 'collocation' : 'word',
      pos: (v.pos as LexiconEntryRecord['pos']) ?? 'other',
      categories: [targetCefr === 'C1' || targetCefr === 'C2' ? 'academic' : 'everyday'],
      meanings: [],
      exampleEn: String(v.exampleEn ?? '').trim(),
      exampleRu: String(v.exampleRu ?? '').trim(),
      exampleUk: String(v.exampleUk ?? '').trim(),
      collocations: Array.isArray(v.collocations) ? v.collocations.map(String).slice(0, 4) : [],
      synonyms: Array.isArray(v.synonyms) ? v.synonyms.map(String).slice(0, 4) : [],
      antonyms: [],
      wordForms: [],
      usageNote: { ru: '', uk: '', en: '' },
      commonMistake: null,
    }))
    .filter((v: LexiconEntryRecord) => v.english.length > 0);

  const pedagogy: UnitPedagogyPack = {
    contrasts: Array.isArray(parsed.contrasts) ? parsed.contrasts.slice(0, 2) : [],
    grammarChecks: Array.isArray(parsed.grammarChecks) ? parsed.grammarChecks.slice(0, 2) : [],
    clozeItems: Array.isArray(parsed.clozeItems) ? parsed.clozeItems.slice(0, 2) : [],
    errorFixes: Array.isArray(parsed.errorFixes) ? parsed.errorFixes.slice(0, 2) : [],
    reading: parsed.reading,
    buildSentence: String(parsed.buildSentence ?? parsed.speakingTarget ?? ''),
    speakingTarget: String(parsed.speakingTarget ?? parsed.buildSentence ?? ''),
    speakingPrompt: parsed.speakingPrompt,
    writingPrompt: parsed.writingPrompt,
    writingAnswer: String(parsed.writingAnswer ?? vocabItems[0]?.english ?? ''),
  };

  const saved = saveGeneratedLessonToDb(lessonId, {
    grammarTitle: parsed.grammarTitle,
    grammarRule: parsed.grammarRule,
    grammarExamples: Array.isArray(parsed.grammarExamples)
      ? parsed.grammarExamples.map(String).slice(0, 3)
      : [],
    pedagogy,
    vocabItems,
  });

    if (!saved) {
      throw new Error('Failed to persist generated lesson.');
    }
    return saved;
  });
}
