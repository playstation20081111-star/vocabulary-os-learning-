import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import type {
  AiTutorMode,
  CorrectionIntensity,
  CourseCategory,
  GrammarCategory,
  LexiconCategory,
  ListeningFormat,
  ReadingGenre,
  UserErrorRecord,
  VideoLessonType,
} from './src/contracts/ecosystem.ts';
import type { CefrLevel, CurriculumLevel, UiLanguage } from './src/contracts/models.ts';
import {
  appendAiConversationMessageInDb,
  clearAiConversationInDb,
  getAiConversationFromDb,
  getCourseDetailFromDb,
  getCoursesFromDb,
  getEcosystemDb,
  getEcosystemOverview,
  getFullLessonFromDb,
  getGrammarTopicByIdFromDb,
  getGrammarTopicsFromDb,
  getLearningAnalyticsFromDb,
  getLevelsFromDb,
  getListeningMaterialByIdFromDb,
  getListeningMaterialsFromDb,
  getModulesFromDb,
  getReadingMaterialByIdFromDb,
  getReadingMaterialsFromDb,
  getUserErrorsFromDb,
  queryLexiconFromDb,
  recordLearningEventInDb,
  recordUserErrorInDb,
  resolveUserErrorInDb,
} from './server/db/ecosystem-db.ts';
import {
  AiServiceNotConfiguredError,
  evaluateWritingSubmission,
  runAiTutorTurn,
} from './server/services/ai-tutor.ts';
import { generateAndPersistLesson } from './server/services/lesson-author.ts';
import { registerMediaAndAdminRoutes } from './server/routes/media-admin-routes.ts';
import { listEnrichedVideos } from './server/services/video-service.ts';
import {
  ensureMediaSchema,
  getCachedWordEnrichment,
  getMediaAssetById,
  logApiUsage,
  saveCachedWordEnrichment,
  type CachedEnrichedWord,
} from './server/db/media-db.ts';
import {
  assertWithinAiBudget,
  BudgetLimitExceededError,
  estimateGeminiTextCostUsd,
  getBudgetStatus,
} from './server/services/budget-guard.ts';
import { createRateLimiter } from './server/services/reliability.ts';

const VALID_CURRICULUM_LEVELS: Set<string> = new Set(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const VALID_CEFR_LEVELS: Set<string> = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const VALID_COURSE_CATEGORIES: Set<string> = new Set(['core', 'skills', 'dialect', 'career', 'life']);
const VALID_GRAMMAR_CATEGORIES: Set<string> = new Set([
  'tenses',
  'structure',
  'modals',
  'conditionals',
  'voice',
  'verbs',
  'syntax',
  'style',
  'errors',
]);
const VALID_LEXICON_CATEGORIES: Set<string> = new Set([
  'phrasal_verbs',
  'collocations',
  'idioms',
  'slang',
  'expressions',
  'academic',
  'business',
  'everyday',
  'irregular_verbs',
  'confusing_words',
  'synonyms',
]);
const VALID_READING_GENRES: Set<string> = new Set([
  'short_story',
  'dialogue',
  'adapted_story',
  'article',
  'news',
  'true_event',
  'biography',
  'popular_science',
  'fiction',
  'classic_lit',
  'modern',
  'graded_reader',
]);
const VALID_LISTENING_FORMATS: Set<string> = new Set([
  'words',
  'phrases',
  'everyday_dialogue',
  'multi_speaker',
  'monologue',
  'interview',
  'story',
  'podcast',
  'news',
  'lecture',
  'natural_speech',
  'professional',
]);
const VALID_VIDEO_TYPES: Set<string> = new Set([
  'grammar_explainer',
  'vocabulary_explainer',
  'native_conversation',
  'everyday_scene',
  'travel_scenario',
  'interview',
  'mini_film',
  'story',
  'documentary',
  'professional',
  'accents',
  'lecture',
]);
const VALID_TUTOR_MODES: Set<string> = new Set([
  'grammar_tutor',
  'vocabulary_tutor',
  'speaking_partner',
  'writing_coach',
  'pronunciation_coach',
  'reading_assistant',
  'listening_coach',
  'exam_trainer',
  'free_conversation',
  'personal_teacher',
]);
const VALID_INTENSITIES: Set<string> = new Set(['gentle', 'balanced', 'strict']);
const VALID_UI_LANGUAGES: Set<string> = new Set(['ru', 'uk', 'en']);
const VALID_ERROR_SOURCES: Set<string> = new Set(['lesson', 'reading', 'listening', 'writing', 'exam']);
const VALID_EVENT_TYPES: Set<string> = new Set([
  'reading_completed',
  'listening_completed',
  'writing_evaluated',
  'lesson_completed',
  'exam_completed',
  'error_resolved',
  'video_spec_practiced',
]);
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const parsedPort = Number(process.env.PORT);
const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ENRICHED_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    english: { type: 'string' },
    translationRu: { type: 'string' },
    translationUk: { type: 'string' },
    ipa: { type: 'string' },
    cefr: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
    kind: {
      type: 'string',
      enum: ['word', 'phrasal_verb', 'idiom', 'collocation', 'sentence'],
    },
    pos: {
      type: 'string',
      enum: ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'phrase', 'other'],
    },
    exampleEn: { type: 'string' },
    exampleRu: { type: 'string' },
    exampleUk: { type: 'string' },
  },
  required: [
    'english',
    'translationRu',
    'translationUk',
    'ipa',
    'cefr',
    'kind',
    'pos',
    'exampleEn',
    'exampleRu',
    'exampleUk',
  ],
};

async function startServer() {
  // Initialize & idempotently seed the relational SQLite learning ecosystem
  getEcosystemDb();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const enrichLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20, bucket: 'enrich' });
  const lessonGenLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 6, bucket: 'lesson_gen' });
  const tutorLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 15, bucket: 'ai_tutor' });
  const writingLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 10, bucket: 'writing_eval' });

  app.get('/api/system/budget-status', (_req, res) => {
    res.json(getBudgetStatus());
  });

  app.post('/api/enrich-word', enrichLimiter, async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const accentCode: 'en-GB' | 'en-US' = req.body?.accent === 'en-US' ? 'en-US' : 'en-GB';
    const accent = accentCode === 'en-US' ? 'General American (US)' : 'British RP (UK)';

    if (!rawText || rawText.length > 160) {
      res.status(400).json({ error: 'Please provide an English word or phrase (1–160 chars).' });
      return;
    }

    const cached = getCachedWordEnrichment(rawText, accentCode);
    if (cached) {
      logApiUsage({
        service: 'dictionary',
        provider: 'sqlite_cache',
        operation: 'enrich_word',
        units: rawText.length,
        estimatedCostUsd: 0,
        status: 'cache_hit',
        latencyMs: 1,
      });
      res.json({ entry: cached, cached: true });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Translation service is unavailable. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const start = Date.now();
    try {
      assertWithinAiBudget('enrich_word');
      const prompt = `Provide accurate dictionary details for the English entry: "${rawText}". Use ${accent} IPA enclosed in forward slashes like /ˈwɜːd/. Give concise, natural Russian and Ukrainian translations, CEFR level, entry kind, part of speech, and one short everyday example sentence with RU and UK translations.`;
      const sys =
        'You are an accurate trilingual English-Russian-Ukrainian lexicographer. Return strictly valid JSON matching the schema.';
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: sys,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ENRICHED_ITEM_SCHEMA,
        },
      });

      const jsonText = interaction.output_text?.trim();
      if (!jsonText) {
        res.status(502).json({ error: 'Empty response from dictionary service.' });
        return;
      }

      const data = JSON.parse(jsonText) as CachedEnrichedWord;
      saveCachedWordEnrichment(data, accentCode);
      logApiUsage({
        service: 'dictionary',
        provider: 'gemini',
        operation: 'enrich_word',
        model: 'gemini-helium',
        units: sys.length + prompt.length + jsonText.length,
        estimatedCostUsd: estimateGeminiTextCostUsd(sys.length + prompt.length, jsonText.length),
        status: 'ok',
        latencyMs: Date.now() - start,
      });
      res.json({ entry: data });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message });
        return;
      }
      logApiUsage({
        service: 'dictionary',
        provider: 'gemini',
        operation: 'enrich_word',
        model: 'gemini-helium',
        units: rawText.length,
        estimatedCostUsd: 0,
        status: 'error',
        latencyMs: Date.now() - start,
      });
      const message = error instanceof Error ? error.message : 'Dictionary lookup failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/enrich-batch', enrichLimiter, async (req, res) => {
    const rawWords: unknown[] = Array.isArray(req.body?.words) ? req.body.words : [];
    const words: string[] = rawWords
      .filter(
        (w: unknown): w is string =>
          typeof w === 'string' && w.trim().length > 0 && w.trim().length <= 120
      )
      .map((w: string) => w.trim())
      .slice(0, 25);
    const accentCode: 'en-GB' | 'en-US' = req.body?.accent === 'en-US' ? 'en-US' : 'en-GB';
    const accent = accentCode === 'en-US' ? 'General American (US)' : 'British RP (UK)';

    if (words.length === 0) {
      res.status(400).json({ error: 'Provide at least one English word or phrase.' });
      return;
    }

    const cachedByIdx = new Map<number, CachedEnrichedWord>();
    const missingWords: Array<{ idx: number; word: string }> = [];
    words.forEach((word, idx) => {
      const hit = getCachedWordEnrichment(word, accentCode);
      if (hit) {
        cachedByIdx.set(idx, hit);
      } else {
        missingWords.push({ idx, word });
      }
    });

    if (missingWords.length === 0) {
      logApiUsage({
        service: 'dictionary',
        provider: 'sqlite_cache',
        operation: 'enrich_batch',
        units: words.length,
        estimatedCostUsd: 0,
        status: 'cache_hit',
        latencyMs: 1,
      });
      res.json({ entries: words.map((_, i) => cachedByIdx.get(i)!), cached: true });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Translation service is unavailable. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const start = Date.now();
    try {
      assertWithinAiBudget('enrich_batch');
      const toQuery = missingWords.map((m) => m.word);
      const prompt = `Enrich these English dictionary entries (preserve order and exact english text). Use ${accent} IPA enclosed in slashes.\nEntries:\n${JSON.stringify(toQuery)}`;
      const sys =
        'You are a concise trilingual English-Russian-Ukrainian lexicographer. Return strictly a JSON array matching the schema.';
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: sys,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: ENRICHED_ITEM_SCHEMA,
          },
        },
      });

      const jsonText = interaction.output_text?.trim();
      if (!jsonText) {
        res.status(502).json({ error: 'Empty response from batch dictionary service.' });
        return;
      }

      const generated = JSON.parse(jsonText) as CachedEnrichedWord[];
      generated.forEach((entry, k) => {
        if (entry?.english) {
          saveCachedWordEnrichment(entry, accentCode);
        }
        const target = missingWords[k];
        if (target && entry) {
          cachedByIdx.set(target.idx, entry);
        }
      });

      logApiUsage({
        service: 'dictionary',
        provider: 'gemini',
        operation: 'enrich_batch',
        model: 'gemini-helium',
        units: sys.length + prompt.length + jsonText.length,
        estimatedCostUsd: estimateGeminiTextCostUsd(sys.length + prompt.length, jsonText.length, 0.002),
        status: 'ok',
        latencyMs: Date.now() - start,
      });

      const merged = words
        .map((_, idx) => cachedByIdx.get(idx))
        .filter((item): item is CachedEnrichedWord => Boolean(item));
      res.json({ entries: merged });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message });
        return;
      }
      logApiUsage({
        service: 'dictionary',
        provider: 'gemini',
        operation: 'enrich_batch',
        model: 'gemini-helium',
        units: missingWords.length,
        estimatedCostUsd: 0,
        status: 'error',
        latencyMs: Date.now() - start,
      });
      const message = error instanceof Error ? error.message : 'Batch dictionary lookup failed.';
      res.status(502).json({ error: message });
    }
  });

  // Ecosystem REST API (SQLite-backed relational curriculum, courses, grammar, lexicon)
  app.get('/api/ecosystem/overview', (_req, res) => {
    try {
      res.json(getEcosystemOverview());
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/levels', (_req, res) => {
    try {
      res.json({ levels: getLevelsFromDb() });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/modules', (req, res) => {
    try {
      const rawLevel = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const level = VALID_CURRICULUM_LEVELS.has(rawLevel)
        ? (rawLevel as CurriculumLevel)
        : undefined;
      if (rawLevel && !level) {
        res.status(400).json({ error: 'Invalid level parameter.' });
        return;
      }
      res.json({ modules: getModulesFromDb(level) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/lessons/:lessonId', (req, res) => {
    try {
      const lessonId = String(req.params.lessonId ?? '').trim();
      if (!SAFE_ID_RE.test(lessonId)) {
        res.status(400).json({ error: 'Invalid lesson ID.' });
        return;
      }
      const lesson = getFullLessonFromDb(lessonId);
      if (!lesson) {
        res.status(404).json({ error: 'Lesson not found.' });
        return;
      }
      res.json({ lesson });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.post('/api/ecosystem/lessons/:lessonId/generate', lessonGenLimiter, async (req, res) => {
    try {
      const lessonId = String(req.params.lessonId ?? '').trim();
      if (!SAFE_ID_RE.test(lessonId)) {
        res.status(400).json({ error: 'Invalid lesson ID.' });
        return;
      }
      const existing = getFullLessonFromDb(lessonId);
      if (!existing) {
        res.status(404).json({ error: 'Lesson not found.' });
        return;
      }
      const lesson = await generateAndPersistLesson(lessonId);
      res.json({ lesson });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : 'Lesson generation failed.';
      const status = message.includes('GEMINI_API_KEY')
        ? 503
        : message.includes('not found')
        ? 404
        : 502;
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/ecosystem/courses', (req, res) => {
    try {
      const rawCat = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const category = VALID_COURSE_CATEGORIES.has(rawCat)
        ? (rawCat as CourseCategory)
        : undefined;
      if (rawCat && !category) {
        res.status(400).json({ error: 'Invalid course category.' });
        return;
      }
      res.json({ courses: getCoursesFromDb(category) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/courses/:courseId', (req, res) => {
    try {
      const courseId = String(req.params.courseId ?? '').trim();
      if (!SAFE_ID_RE.test(courseId)) {
        res.status(400).json({ error: 'Invalid course ID.' });
        return;
      }
      const detail = getCourseDetailFromDb(courseId);
      if (!detail) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      res.json(detail);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/grammar', (req, res) => {
    try {
      const rawLevel = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const rawCat = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : undefined;
      const level = VALID_CURRICULUM_LEVELS.has(rawLevel)
        ? (rawLevel as CurriculumLevel)
        : undefined;
      const category = VALID_GRAMMAR_CATEGORIES.has(rawCat)
        ? (rawCat as GrammarCategory)
        : undefined;
      if ((rawLevel && !level) || (rawCat && !category)) {
        res.status(400).json({ error: 'Invalid grammar filter parameter.' });
        return;
      }
      res.json({ topics: getGrammarTopicsFromDb({ level, category, query }) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/grammar/:topicId', (req, res) => {
    try {
      const topicId = String(req.params.topicId ?? '').trim();
      if (!SAFE_ID_RE.test(topicId)) {
        res.status(400).json({ error: 'Invalid grammar topic ID.' });
        return;
      }
      const topic = getGrammarTopicByIdFromDb(topicId);
      if (!topic) {
        res.status(404).json({ error: 'Grammar topic not found.' });
        return;
      }
      res.json({ topic });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/lexicon', (req, res) => {
    try {
      const rawCat = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const rawCefr = typeof req.query.cefr === 'string' ? req.query.cefr.trim() : '';
      const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : undefined;
      const rawLimit = Number(req.query.limit ?? 80);
      const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(200, Math.round(rawLimit))) : 80;
      const category = VALID_LEXICON_CATEGORIES.has(rawCat)
        ? (rawCat as LexiconCategory)
        : undefined;
      const cefr = VALID_CEFR_LEVELS.has(rawCefr) ? (rawCefr as CefrLevel) : undefined;
      if ((rawCat && !category) || (rawCefr && !cefr)) {
        res.status(400).json({ error: 'Invalid lexicon filter parameter.' });
        return;
      }
      res.json(queryLexiconFromDb({ category, cefr, query, limit }));
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  // --- Phase 2: Reading, Listening, Video Specs, Error Lab, Analytics, AI Teacher & Writing ---
  app.get('/api/ecosystem/reading', (req, res) => {
    try {
      const rawLevel = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const rawGenre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
      const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : undefined;
      const level = VALID_CURRICULUM_LEVELS.has(rawLevel)
        ? (rawLevel as CurriculumLevel)
        : undefined;
      const genre = VALID_READING_GENRES.has(rawGenre) ? (rawGenre as ReadingGenre) : undefined;
      if ((rawLevel && !level) || (rawGenre && !genre)) {
        res.status(400).json({ error: 'Invalid reading filter parameter.' });
        return;
      }
      res.json({ items: getReadingMaterialsFromDb({ level, genre, query }) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/reading/:id', (req, res) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!SAFE_ID_RE.test(id)) {
        res.status(400).json({ error: 'Invalid reading material ID.' });
        return;
      }
      const item = getReadingMaterialByIdFromDb(id);
      if (!item) {
        res.status(404).json({ error: 'Reading material not found.' });
        return;
      }
      res.json({ item });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/listening', (req, res) => {
    try {
      const rawLevel = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const rawFormat = typeof req.query.format === 'string' ? req.query.format.trim() : '';
      const rawAccent = typeof req.query.accent === 'string' ? req.query.accent.trim() : '';
      const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : undefined;
      const level = VALID_CURRICULUM_LEVELS.has(rawLevel)
        ? (rawLevel as CurriculumLevel)
        : undefined;
      const format = VALID_LISTENING_FORMATS.has(rawFormat)
        ? (rawFormat as ListeningFormat)
        : undefined;
      const accent = rawAccent === 'en-GB' || rawAccent === 'en-US' ? rawAccent : undefined;
      if ((rawLevel && !level) || (rawFormat && !format) || (rawAccent && !accent)) {
        res.status(400).json({ error: 'Invalid listening filter parameter.' });
        return;
      }
      const raw = getListeningMaterialsFromDb({ level, format, accent, query });
      const db = ensureMediaSchema();
      const audioRows = db
        .prepare('SELECT id, audio_asset_id FROM listening_materials')
        .all() as Array<{ id: string; audio_asset_id: string | null }>;
      const byId = new Map(audioRows.map((r) => [r.id, r.audio_asset_id]));
      const items = raw.map((item) => {
        const assetId = byId.get(item.id) ?? null;
        const asset = assetId ? getMediaAssetById(assetId) : null;
        return {
          ...item,
          audioAssetId: asset && asset.status === 'ready' ? asset.id : null,
          audioStatus: asset && asset.status === 'ready' ? ('audio_ready' as const) : ('audio_pending' as const),
        };
      });
      res.json({ items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/listening/:id', (req, res) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!SAFE_ID_RE.test(id)) {
        res.status(400).json({ error: 'Invalid listening material ID.' });
        return;
      }
      const item = getListeningMaterialByIdFromDb(id);
      if (!item) {
        res.status(404).json({ error: 'Listening material not found.' });
        return;
      }
      const db = ensureMediaSchema();
      const row = db
        .prepare('SELECT audio_asset_id FROM listening_materials WHERE id = ?')
        .get(id) as { audio_asset_id: string | null } | undefined;
      const asset = row?.audio_asset_id ? getMediaAssetById(row.audio_asset_id) : null;
      res.json({
        item: {
          ...item,
          audioAssetId: asset && asset.status === 'ready' ? asset.id : null,
          audioStatus: asset && asset.status === 'ready' ? ('audio_ready' as const) : ('audio_pending' as const),
        },
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/videos', (req, res) => {
    try {
      const rawLevel = typeof req.query.level === 'string' ? req.query.level.trim() : '';
      const rawType = typeof req.query.type === 'string' ? req.query.type.trim() : '';
      const level = VALID_CURRICULUM_LEVELS.has(rawLevel)
        ? (rawLevel as CurriculumLevel)
        : undefined;
      const type = VALID_VIDEO_TYPES.has(rawType) ? (rawType as VideoLessonType) : undefined;
      if ((rawLevel && !level) || (rawType && !type)) {
        res.status(400).json({ error: 'Invalid video filter parameter.' });
        return;
      }
      res.json({ items: listEnrichedVideos({ level, type }) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/errors', (req, res) => {
    try {
      const rawResolved = typeof req.query.resolved === 'string' ? req.query.resolved.trim() : '';
      let resolved: boolean | undefined;
      if (rawResolved === 'true' || rawResolved === '1') resolved = true;
      else if (rawResolved === 'false' || rawResolved === '0') resolved = false;
      else if (rawResolved) {
        res.status(400).json({ error: 'Invalid resolved parameter.' });
        return;
      }
      res.json({ items: getUserErrorsFromDb(resolved) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.post('/api/ecosystem/errors', (req, res) => {
    try {
      const sourceType = String(req.body?.sourceType ?? '').trim();
      const sourceId = String(req.body?.sourceId ?? '').trim().slice(0, 80);
      const cefr = String(req.body?.cefr ?? 'A1').trim();
      const prompt = String(req.body?.prompt ?? '').trim().slice(0, 400);
      const userAnswer = String(req.body?.userAnswer ?? '').trim().slice(0, 300);
      const correctAnswer = String(req.body?.correctAnswer ?? '').trim().slice(0, 300);
      const explanation = String(req.body?.explanation ?? '').trim().slice(0, 500);
      if (
        !VALID_ERROR_SOURCES.has(sourceType) ||
        !VALID_CURRICULUM_LEVELS.has(cefr) ||
        !sourceId ||
        !prompt ||
        !correctAnswer
      ) {
        res.status(400).json({ error: 'Invalid error record payload.' });
        return;
      }
      const item = recordUserErrorInDb({
        sourceType: sourceType as UserErrorRecord['sourceType'],
        sourceId,
        cefr: cefr as CurriculumLevel,
        prompt,
        userAnswer,
        correctAnswer,
        explanation,
      });
      res.status(201).json({ item });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.post('/api/ecosystem/errors/:id/resolve', (req, res) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!SAFE_ID_RE.test(id)) {
        res.status(400).json({ error: 'Invalid error ID.' });
        return;
      }
      const item = resolveUserErrorInDb(id);
      if (!item) {
        res.status(404).json({ error: 'Error record not found.' });
        return;
      }
      recordLearningEventInDb({ eventType: 'error_resolved', entityId: id, cefr: item.cefr });
      res.json({ item });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.post('/api/ecosystem/events', (req, res) => {
    try {
      const eventType = String(req.body?.eventType ?? '').trim();
      if (!VALID_EVENT_TYPES.has(eventType)) {
        res.status(400).json({ error: 'Invalid learning event type.' });
        return;
      }
      const entityId =
        typeof req.body?.entityId === 'string' ? req.body.entityId.trim().slice(0, 80) : null;
      const rawCefr = typeof req.body?.cefr === 'string' ? req.body.cefr.trim() : '';
      const cefr = VALID_CURRICULUM_LEVELS.has(rawCefr) ? rawCefr : null;
      const score =
        typeof req.body?.score === 'number' && Number.isFinite(req.body.score)
          ? Math.max(0, Math.min(100, req.body.score))
          : null;
      const meta =
        req.body?.meta && typeof req.body.meta === 'object' && !Array.isArray(req.body.meta)
          ? (req.body.meta as Record<string, unknown>)
          : {};
      const saved = recordLearningEventInDb({ eventType, entityId, cefr, score, meta });
      res.status(201).json(saved);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/analytics', (_req, res) => {
    try {
      res.json(getLearningAnalyticsFromDb());
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.get('/api/ecosystem/ai/conversations', (req, res) => {
    try {
      const rawMode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';
      if (!VALID_TUTOR_MODES.has(rawMode)) {
        res.status(400).json({ error: 'Invalid AI tutor mode.' });
        return;
      }
      res.json({ messages: getAiConversationFromDb(rawMode as AiTutorMode) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.delete('/api/ecosystem/ai/conversations', (req, res) => {
    try {
      const rawMode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';
      if (!VALID_TUTOR_MODES.has(rawMode)) {
        res.status(400).json({ error: 'Invalid AI tutor mode.' });
        return;
      }
      clearAiConversationInDb(rawMode as AiTutorMode);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Database error.' });
    }
  });

  app.post('/api/ai/tutor', tutorLimiter, async (req, res) => {
    try {
      const rawMode = String(req.body?.mode ?? 'personal_teacher').trim();
      const rawCefr = String(req.body?.cefr ?? 'B1').trim();
      const rawIntensity = String(req.body?.intensity ?? 'balanced').trim();
      const rawLang = String(req.body?.uiLanguage ?? 'ru').trim();
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (
        !VALID_TUTOR_MODES.has(rawMode) ||
        !VALID_CURRICULUM_LEVELS.has(rawCefr) ||
        !VALID_INTENSITIES.has(rawIntensity) ||
        !VALID_UI_LANGUAGES.has(rawLang) ||
        !message ||
        message.length > 1500
      ) {
        res.status(400).json({ error: 'Invalid AI tutor request payload.' });
        return;
      }
      const mode = rawMode as AiTutorMode;
      const cefr = rawCefr as CurriculumLevel;
      const intensity = rawIntensity as CorrectionIntensity;
      const uiLanguage = rawLang as UiLanguage;
      const history = getAiConversationFromDb(mode);
      const openErrors = getUserErrorsFromDb(false);

      const reply = await runAiTutorTurn({
        mode,
        cefr,
        intensity,
        uiLanguage,
        message,
        history,
        openErrors,
      });

      const userMsg = appendAiConversationMessageInDb(mode, { role: 'user', content: message });
      const assistantMsg = appendAiConversationMessageInDb(mode, {
        role: 'assistant',
        content: reply.reply,
        corrections: reply.corrections,
        tips: reply.tips,
      });
      res.json({ reply, userMsg, assistantMsg });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message });
        return;
      }
      if (error instanceof AiServiceNotConfiguredError) {
        res.status(503).json({ error: error.message });
        return;
      }
      res.status(502).json({ error: error instanceof Error ? error.message : 'AI tutor failed.' });
    }
  });

  app.post('/api/ai/writing-evaluate', writingLimiter, async (req, res) => {
    try {
      const rawCefr = String(req.body?.cefr ?? 'B1').trim();
      const rawLang = String(req.body?.uiLanguage ?? 'ru').trim();
      const taskType = String(req.body?.taskType ?? 'paragraph').trim().slice(0, 60);
      const prompt = String(req.body?.prompt ?? '').trim().slice(0, 600);
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (
        !VALID_CURRICULUM_LEVELS.has(rawCefr) ||
        !VALID_UI_LANGUAGES.has(rawLang) ||
        !text ||
        text.length < 10 ||
        text.length > 4000
      ) {
        res.status(400).json({ error: 'Provide writing text between 10 and 4000 characters.' });
        return;
      }
      const evaluation = await evaluateWritingSubmission({
        cefr: rawCefr as CurriculumLevel,
        taskType,
        prompt: prompt || 'General English writing task',
        text,
        uiLanguage: rawLang as UiLanguage,
      });
      recordLearningEventInDb({
        eventType: 'writing_evaluated',
        cefr: rawCefr,
        score: evaluation.overallScore,
        meta: { taskType, wordCount: text.split(/\s+/).filter(Boolean).length },
      });
      res.json({ evaluation });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message });
        return;
      }
      if (error instanceof AiServiceNotConfiguredError) {
        res.status(503).json({ error: error.message });
        return;
      }
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Writing evaluation failed.',
      });
    }
  });

  app.get('/api/app-version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (isProduction) {
      const versionFile = path.resolve(__dirname, 'dist', 'version.json');
      try {
        if (fs.existsSync(versionFile)) {
          const parsed = JSON.parse(fs.readFileSync(versionFile, 'utf8')) as {
            buildId?: string;
            builtAt?: string;
          };
          res.json({
            buildId: parsed.buildId ?? 'prod',
            builtAt: parsed.builtAt ?? null,
          });
          return;
        }
      } catch {
        // Fall through to default payload
      }
    }

    res.json({ buildId: 'dev-live', builtAt: null });
  });

  registerMediaAndAdminRoutes(app);

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
