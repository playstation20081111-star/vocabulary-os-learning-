import { GoogleGenAI } from '@google/genai';
import type {
  AiTutorMessage,
  AiTutorMode,
  AiTutorReply,
  CorrectionIntensity,
  UserErrorRecord,
  WritingEvaluationResult,
} from '../../src/contracts/ecosystem.ts';
import type { CefrLevel, CurriculumLevel, UiLanguage } from '../../src/contracts/models.ts';
import { logApiUsage } from '../db/media-db.ts';
import { assertWithinAiBudget, estimateGeminiTextCostUsd } from './budget-guard.ts';

export class AiServiceNotConfiguredError extends Error {
  constructor(message = 'GEMINI_API_KEY is not configured on the server.') {
    super(message);
    this.name = 'AiServiceNotConfiguredError';
  }
}

const MODE_INSTRUCTIONS: Record<AiTutorMode, string> = {
  grammar_tutor:
    'You are an expert English grammar tutor. Diagnose grammar slips accurately, state the underlying rule briefly, and contrast wrong vs natural forms.',
  vocabulary_tutor:
    'You are a precision vocabulary coach. Teach natural collocations, register differences, near-synonyms, and memorable example sentences matched to the learner CEFR level.',
  speaking_partner:
    'You are a warm, engaging English conversation partner. Keep replies lively and concise (2-4 sentences), ask a natural follow-up question, and gently polish phrasing when helpful.',
  writing_coach:
    'You are an academic & professional English writing editor. Elevate structure, clarity, cohesion, tone, and lexical accuracy while preserving the learner voice.',
  pronunciation_coach:
    'You are a British & American English phonetics coach. Include exact IPA transcription for tricky words, mark stressed syllables, and point out connected speech / linking tips.',
  reading_assistant:
    'You are a reading comprehension tutor. Unpack dense clauses, explain idioms or author intent clearly, and test understanding with concise questions.',
  listening_coach:
    'You are a listening skills coach. Explain reductions, weak forms, assimilation, and spoken idioms that learners miss at natural speed.',
  exam_trainer:
    'You are a strict NMT / ZNO / IELTS / Cambridge exam trainer. Grade against official criteria, flag distractor traps, and coach high-scoring formulations.',
  free_conversation:
    'You are a friendly native-level English conversationalist. Chat naturally on any topic, matching pace and vocabulary just slightly above the learner level (i+1).',
  personal_teacher:
    'You are the learner’s dedicated personal English teacher who tracks their recurring mistakes, celebrates genuine progress, and suggests the next concrete drill.',
};

const INTENSITY_GUIDANCE: Record<CorrectionIntensity, string> = {
  gentle: 'Only correct errors that block comprehension; focus on encouragement and 0-1 key correction.',
  balanced: 'Highlight the 1-3 most impactful grammar or phrasing improvements clearly without overwhelming.',
  strict: 'Catch every grammar, preposition, article, register, and naturalness nuance thoroughly.',
};

const AI_TUTOR_REPLY_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    corrections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          original: { type: 'string' },
          improved: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['original', 'improved', 'reason'],
      },
    },
    tips: { type: 'array', items: { type: 'string' } },
    suggestedFollowUps: { type: 'array', items: { type: 'string' } },
  },
  required: ['reply', 'corrections', 'tips', 'suggestedFollowUps'],
};

const WRITING_EVAL_SCHEMA = {
  type: 'object',
  properties: {
    overallScore: { type: 'integer' },
    cefrEstimate: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
    scores: {
      type: 'object',
      properties: {
        grammar: { type: 'integer' },
        vocabulary: { type: 'integer' },
        coherence: { type: 'integer' },
        task: { type: 'integer' },
        naturalness: { type: 'integer' },
      },
      required: ['grammar', 'vocabulary', 'coherence', 'task', 'naturalness'],
    },
    correctedText: { type: 'string' },
    feedback: { type: 'string' },
    keyIssues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          original: { type: 'string' },
          improved: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['original', 'improved', 'reason'],
      },
    },
  },
  required: ['overallScore', 'cefrEstimate', 'scores', 'correctedText', 'feedback', 'keyIssues'],
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AiServiceNotConfiguredError(
      'AI features require GEMINI_API_KEY configured in server environment secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function uiLangName(lang: UiLanguage): string {
  if (lang === 'uk') return 'Ukrainian';
  if (lang === 'en') return 'English';
  return 'Russian';
}

export async function runAiTutorTurn(params: {
  mode: AiTutorMode;
  cefr: CurriculumLevel;
  intensity: CorrectionIntensity;
  uiLanguage: UiLanguage;
  message: string;
  history: AiTutorMessage[];
  openErrors: UserErrorRecord[];
}): Promise<AiTutorReply> {
  const ai = getAiClient();
  const levelLabel = params.cefr === 'A0' ? 'Pre-A1 (absolute beginner)' : params.cefr;
  const recentHistory = params.history
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
    .join('\n');

  const errorContext =
    params.openErrors.length > 0 &&
    (params.mode === 'personal_teacher' || params.mode === 'grammar_tutor' || params.mode === 'exam_trainer')
      ? `\nLearner's recent unresolved mistakes from DB:\n${params.openErrors
          .slice(0, 5)
          .map((e) => `- Prompt: "${e.prompt}" | Learner wrote: "${e.userAnswer}" | Correct: "${e.correctAnswer}"`)
          .join('\n')}\nReference these naturally only when relevant to the student's question.`
      : '';

  const systemInstruction = `${MODE_INSTRUCTIONS[params.mode]}
Target learner level: ${levelLabel}.
Correction policy: ${INTENSITY_GUIDANCE[params.intensity]}
Write explanations, correction reasons, and tips in ${uiLangName(params.uiLanguage)}, while keeping English examples and conversation naturally in English.
Never fabricate facts or claim to have heard audio you did not receive.
Return strictly valid JSON matching the schema.`;

  assertWithinAiBudget('ai_tutor');

  const prompt = `${recentHistory ? `Conversation history:\n${recentHistory}\n\n` : ''}${errorContext}
Student's new message:
"${params.message}"

Respond as the tutor in the selected mode.`;

  const start = Date.now();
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
        schema: AI_TUTOR_REPLY_SCHEMA,
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('AI Tutor returned an empty response.');
    }
    const parsed = JSON.parse(raw) as Partial<AiTutorReply>;
    logApiUsage({
      service: 'ai_tutor',
      provider: 'gemini',
      operation: `tutor_${params.mode}`,
      model: 'gemini-helium',
      units: systemInstruction.length + prompt.length + raw.length,
      estimatedCostUsd: estimateGeminiTextCostUsd(systemInstruction.length + prompt.length, raw.length),
      status: 'ok',
      latencyMs: Date.now() - start,
    });
    return {
      reply: String(parsed.reply ?? '').trim(),
      corrections: Array.isArray(parsed.corrections) ? parsed.corrections.slice(0, 5) : [],
      tips: Array.isArray(parsed.tips) ? parsed.tips.map(String).slice(0, 4) : [],
      suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
        ? parsed.suggestedFollowUps.map(String).slice(0, 3)
        : [],
    };
  } catch (err) {
    logApiUsage({
      service: 'ai_tutor',
      provider: 'gemini',
      operation: `tutor_${params.mode}`,
      model: 'gemini-helium',
      units: prompt.length,
      estimatedCostUsd: 0,
      status: 'error',
      latencyMs: Date.now() - start,
    });
    throw err;
  }
}

function clampScore(v: unknown): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

export async function evaluateWritingSubmission(params: {
  cefr: CurriculumLevel;
  taskType: string;
  prompt: string;
  text: string;
  uiLanguage: UiLanguage;
}): Promise<WritingEvaluationResult> {
  const ai = getAiClient();
  const levelLabel = params.cefr === 'A0' ? 'Pre-A1' : params.cefr;
  const prompt = `Evaluate this English writing submission honestly and rigorously.
Target level: ${levelLabel}
Task type: ${params.taskType}
Task prompt: "${params.prompt}"

Student's writing:
"""
${params.text}
"""

Score each criterion 0-100: grammar, vocabulary, coherence, task, naturalness.
Compute overallScore (0-100) and cefrEstimate (A1..C2).
Provide a clean correctedText preserving the student's intended meaning.
Write feedback and keyIssues[].reason in ${uiLangName(params.uiLanguage)}.`;

  assertWithinAiBudget('writing_evaluate');

  const systemInstruction =
    'You are an accredited CEFR writing examiner and editor. Give honest, concrete, rubric-grounded feedback with zero fluff. Return strictly valid JSON matching the schema.';
  const start = Date.now();
  let raw: string | undefined;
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
        schema: WRITING_EVAL_SCHEMA,
      },
    });

    raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Writing evaluator returned an empty response.');
    }
    logApiUsage({
      service: 'writing_coach',
      provider: 'gemini',
      operation: 'evaluate',
      model: 'gemini-helium',
      units: systemInstruction.length + prompt.length + raw.length,
      estimatedCostUsd: estimateGeminiTextCostUsd(systemInstruction.length + prompt.length, raw.length),
      status: 'ok',
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    logApiUsage({
      service: 'writing_coach',
      provider: 'gemini',
      operation: 'evaluate',
      model: 'gemini-helium',
      units: prompt.length,
      estimatedCostUsd: 0,
      status: 'error',
      latencyMs: Date.now() - start,
    });
    throw err;
  }

  const parsed = JSON.parse(raw) as Partial<WritingEvaluationResult>;
  const validCefr: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const est = validCefr.includes(parsed.cefrEstimate as CefrLevel)
    ? (parsed.cefrEstimate as CefrLevel)
    : params.cefr === 'A0'
      ? 'A1'
      : params.cefr;

  return {
    overallScore: clampScore(parsed.overallScore),
    cefrEstimate: est,
    scores: {
      grammar: clampScore(parsed.scores?.grammar),
      vocabulary: clampScore(parsed.scores?.vocabulary),
      coherence: clampScore(parsed.scores?.coherence),
      task: clampScore(parsed.scores?.task),
      naturalness: clampScore(parsed.scores?.naturalness),
    },
    correctedText: String(parsed.correctedText ?? params.text).trim(),
    feedback: String(parsed.feedback ?? '').trim(),
    keyIssues: Array.isArray(parsed.keyIssues) ? parsed.keyIssues.slice(0, 6) : [],
  };
}
