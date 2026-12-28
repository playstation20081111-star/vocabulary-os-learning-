import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AiCorrectionItem,
  AiTutorMessage,
  AiTutorMode,
  CourseCategory,
  CourseRecord,
  EcosystemLessonArchetype,
  EcosystemOverview,
  FullLessonRecord,
  GrammarCategory,
  GrammarTopicRecord,
  LearningAnalyticsSummary,
  LessonContentStatus,
  LessonSummaryRecord,
  LevelRecord,
  LexiconCategory,
  LexiconEntryRecord,
  ListeningFormat,
  ListeningMaterialRecord,
  ModuleRecord,
  ReadingGenre,
  ReadingMaterialRecord,
  UserErrorRecord,
  VideoLessonSpec,
  VideoLessonType,
} from '../../src/contracts/ecosystem.ts';
import type {
  CefrLevel,
  CurriculumLevel,
  LocalizedText,
  UnitPedagogyPack,
  VocabEntry,
} from '../../src/contracts/models.ts';
import { CURRICULUM_UNITS } from '../../src/data/curriculum.ts';
import { COURSES_CATALOG } from '../../src/data/ecosystem/courses-catalog.ts';
import { GRAMMAR_LIBRARY } from '../../src/data/ecosystem/grammar-library.ts';
import { EXTENDED_LEXICON_ENTRIES } from '../../src/data/ecosystem/lexicon-extended.ts';
import { LISTENING_LIBRARY } from '../../src/data/ecosystem/listening-library.ts';
import { READING_LIBRARY } from '../../src/data/ecosystem/reading-library.ts';
import { ALL_MODULE_BLUEPRINTS, LEVEL_SEEDS } from '../../src/data/ecosystem/syllabus-matrix.ts';
import { VIDEO_CATALOG } from '../../src/data/ecosystem/video-catalog.ts';
import { EXAM_VARIANTS } from '../../src/data/exams.ts';
import { UNIT_PEDAGOGY } from '../../src/data/lesson-content.ts';
import { STARTER_VOCAB_ENTRIES } from '../../src/data/starter-vocab.ts';
import { INTERACTIVE_STORIES } from '../../src/data/stories.ts';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'aura-ecosystem.sqlite');

const ALL_LEXICON_CATEGORIES: LexiconCategory[] = [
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
];

function inferStarterCategories(entry: VocabEntry): LexiconCategory[] {
  const cats = new Set<LexiconCategory>();
  if (entry.kind === 'phrasal_verb') cats.add('phrasal_verbs');
  if (entry.kind === 'idiom') cats.add('idioms');
  if (entry.kind === 'collocation') cats.add('collocations');
  if (entry.kind === 'sentence') cats.add('expressions');
  if (entry.cefr === 'A1' || entry.cefr === 'A2') cats.add('everyday');
  if (entry.cefr === 'C1' || entry.cefr === 'C2') cats.add('academic');
  if (
    /deadline|negotiate|meeting|receipt|discount|budget|strategy|consensus|mitigate|feasible|viable|stakeholder/i.test(
      entry.english + ' ' + entry.exampleEn
    )
  ) {
    cats.add('business');
  }
  if (cats.size === 0) cats.add('everyday');
  return Array.from(cats);
}

function starterToLexicon(entry: VocabEntry): LexiconEntryRecord {
  return {
    id: entry.id,
    english: entry.english,
    translationRu: entry.translationRu,
    translationUk: entry.translationUk,
    ipa: entry.ipa,
    cefr: entry.cefr,
    kind: entry.kind,
    pos: entry.pos,
    categories: inferStarterCategories(entry),
    meanings: [],
    exampleEn: entry.exampleEn,
    exampleRu: entry.exampleRu,
    exampleUk: entry.exampleUk,
    collocations: [],
    synonyms: [],
    antonyms: [],
    wordForms: [],
    usageNote: { ru: '', uk: '', en: '' },
    commonMistake: null,
  };
}

let dbInstance: DatabaseSync | null = null;

function createSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS levels (
      code TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      can_do_ru TEXT NOT NULL,
      can_do_uk TEXT NOT NULL,
      can_do_en TEXT NOT NULL,
      summary_ru TEXT NOT NULL,
      summary_uk TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      accent_gradient TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      level_code TEXT NOT NULL,
      module_number INTEGER NOT NULL,
      theme_slug TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      can_do_ru TEXT NOT NULL,
      can_do_uk TEXT NOT NULL,
      can_do_en TEXT NOT NULL,
      grammar_focus TEXT NOT NULL,
      grammar_topic_id TEXT,
      vocab_tag TEXT NOT NULL,
      prereq_module_id TEXT,
      FOREIGN KEY (level_code) REFERENCES levels(code)
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      level_code TEXT NOT NULL,
      lesson_number INTEGER NOT NULL,
      global_order INTEGER NOT NULL,
      archetype TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      objective_ru TEXT NOT NULL,
      objective_uk TEXT NOT NULL,
      objective_en TEXT NOT NULL,
      summary_ru TEXT NOT NULL,
      summary_uk TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'syllabus',
      prev_lesson_id TEXT,
      next_lesson_id TEXT,
      grammar_topic_id TEXT,
      grammar_title_ru TEXT,
      grammar_title_uk TEXT,
      grammar_title_en TEXT,
      grammar_rule_ru TEXT,
      grammar_rule_uk TEXT,
      grammar_rule_en TEXT,
      grammar_examples_json TEXT,
      pedagogy_json TEXT,
      vocab_ids_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (module_id) REFERENCES modules(id)
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      subtitle_ru TEXT NOT NULL,
      subtitle_uk TEXT NOT NULL,
      subtitle_en TEXT NOT NULL,
      cefr_from TEXT NOT NULL,
      cefr_to TEXT NOT NULL,
      estimated_hours INTEGER NOT NULL,
      accent_gradient TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      module_ids_json TEXT NOT NULL,
      grammar_ids_json TEXT NOT NULL,
      vocab_categories_json TEXT NOT NULL,
      story_ids_json TEXT NOT NULL,
      exam_ids_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS course_modules (
      course_id TEXT NOT NULL,
      module_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      PRIMARY KEY (course_id, module_id)
    );

    CREATE TABLE IF NOT EXISTS grammar_topics (
      id TEXT PRIMARY KEY,
      cefr TEXT NOT NULL,
      category TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      explanation_ru TEXT NOT NULL,
      explanation_uk TEXT NOT NULL,
      explanation_en TEXT NOT NULL,
      formula TEXT NOT NULL,
      affirmative TEXT NOT NULL,
      negative TEXT NOT NULL,
      question TEXT NOT NULL,
      examples_json TEXT NOT NULL,
      comparison_ru TEXT NOT NULL,
      comparison_uk TEXT NOT NULL,
      comparison_en TEXT NOT NULL,
      exceptions_ru TEXT NOT NULL,
      exceptions_uk TEXT NOT NULL,
      exceptions_en TEXT NOT NULL,
      common_mistakes_json TEXT NOT NULL,
      exercises_json TEXT NOT NULL,
      quiz_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lexicon_entries (
      id TEXT PRIMARY KEY,
      english TEXT NOT NULL,
      translation_ru TEXT NOT NULL,
      translation_uk TEXT NOT NULL,
      ipa TEXT NOT NULL,
      cefr TEXT NOT NULL,
      kind TEXT NOT NULL,
      pos TEXT NOT NULL,
      categories_json TEXT NOT NULL,
      meanings_json TEXT NOT NULL,
      example_en TEXT NOT NULL,
      example_ru TEXT NOT NULL,
      example_uk TEXT NOT NULL,
      collocations_json TEXT NOT NULL,
      synonyms_json TEXT NOT NULL,
      antonyms_json TEXT NOT NULL,
      word_forms_json TEXT NOT NULL,
      usage_note_ru TEXT NOT NULL,
      usage_note_uk TEXT NOT NULL,
      usage_note_en TEXT NOT NULL,
      common_mistake_ru TEXT,
      common_mistake_uk TEXT,
      common_mistake_en TEXT
    );

    CREATE TABLE IF NOT EXISTS lesson_vocab_links (
      lesson_id TEXT NOT NULL,
      lexicon_id TEXT NOT NULL,
      PRIMARY KEY (lesson_id, lexicon_id)
    );

    CREATE INDEX IF NOT EXISTS idx_modules_level ON modules(level_code, module_number);
    CREATE INDEX IF NOT EXISTS idx_lessons_module ON lessons(module_id, lesson_number);
    CREATE INDEX IF NOT EXISTS idx_lessons_level ON lessons(level_code, global_order);
    CREATE INDEX IF NOT EXISTS idx_grammar_cefr ON grammar_topics(cefr);
    CREATE INDEX IF NOT EXISTS idx_lexicon_cefr ON lexicon_entries(cefr);

    CREATE TABLE IF NOT EXISTS reading_materials (
      id TEXT PRIMARY KEY,
      cefr TEXT NOT NULL,
      genre TEXT NOT NULL,
      topic_tag TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      author_note TEXT NOT NULL,
      license_type TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      word_count INTEGER NOT NULL,
      paragraphs_en_json TEXT NOT NULL,
      paragraphs_ru_json TEXT NOT NULL,
      paragraphs_uk_json TEXT NOT NULL,
      glossary_json TEXT NOT NULL,
      questions_json TEXT NOT NULL,
      retell_prompt_ru TEXT NOT NULL,
      retell_prompt_uk TEXT NOT NULL,
      retell_prompt_en TEXT NOT NULL,
      writing_prompt_ru TEXT NOT NULL,
      writing_prompt_uk TEXT NOT NULL,
      writing_prompt_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listening_materials (
      id TEXT PRIMARY KEY,
      cefr TEXT NOT NULL,
      format TEXT NOT NULL,
      accent TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      summary_ru TEXT NOT NULL,
      summary_uk TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      duration_sec INTEGER NOT NULL,
      segments_json TEXT NOT NULL,
      hard_words_json TEXT NOT NULL,
      questions_json TEXT NOT NULL,
      dictation_sentence TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS video_specs (
      id TEXT PRIMARY KEY,
      cefr TEXT NOT NULL,
      type TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_uk TEXT NOT NULL,
      title_en TEXT NOT NULL,
      summary_ru TEXT NOT NULL,
      summary_uk TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      duration_sec INTEGER NOT NULL,
      accent TEXT NOT NULL,
      status TEXT NOT NULL,
      stream_url TEXT,
      integration_note_ru TEXT NOT NULL,
      integration_note_uk TEXT NOT NULL,
      integration_note_en TEXT NOT NULL,
      pre_watch_task_ru TEXT NOT NULL,
      pre_watch_task_uk TEXT NOT NULL,
      pre_watch_task_en TEXT NOT NULL,
      while_watch_check_json TEXT NOT NULL,
      post_watch_prompt_ru TEXT NOT NULL,
      post_watch_prompt_uk TEXT NOT NULL,
      post_watch_prompt_en TEXT NOT NULL,
      key_lines_json TEXT NOT NULL,
      vocab_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_errors (
      id TEXT PRIMARY KEY,
      source_type TEXT NOT NULL,
      source_id TEXT NOT NULL,
      cefr TEXT NOT NULL,
      prompt TEXT NOT NULL,
      user_answer TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      explanation TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS learning_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      entity_id TEXT,
      cefr TEXT,
      score REAL,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      corrections_json TEXT,
      tips_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_reading_cefr ON reading_materials(cefr, genre);
    CREATE INDEX IF NOT EXISTS idx_listening_cefr ON listening_materials(cefr, format);
    CREATE INDEX IF NOT EXISTS idx_video_cefr ON video_specs(cefr, type);
    CREATE INDEX IF NOT EXISTS idx_user_errors_resolved ON user_errors(resolved, created_at);
    CREATE INDEX IF NOT EXISTS idx_learning_events_type ON learning_events(event_type, created_at);
    CREATE INDEX IF NOT EXISTS idx_ai_conv_mode ON ai_conversations(mode, created_at);
  `);
}

function seedIfNeeded(db: DatabaseSync) {
  const existingLessons = db.prepare('SELECT COUNT(*) as c FROM lessons').get() as { c: number };
  const existingGrammar = db.prepare('SELECT COUNT(*) as c FROM grammar_topics').get() as { c: number };
  const existingCourses = db.prepare('SELECT COUNT(*) as c FROM courses').get() as { c: number };
  const existingLex = db.prepare('SELECT COUNT(*) as c FROM lexicon_entries').get() as { c: number };

  const nowIso = new Date().toISOString();
  const unitById = new Map(CURRICULUM_UNITS.map((u) => [u.id, u]));

  db.exec('BEGIN TRANSACTION');
  try {
    // 1. Seed Levels
    const insertLevel = db.prepare(`
      INSERT OR REPLACE INTO levels (
        code, label, title_ru, title_uk, title_en,
        can_do_ru, can_do_uk, can_do_en,
        summary_ru, summary_uk, summary_en,
        accent_gradient, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const lvl of LEVEL_SEEDS) {
      insertLevel.run(
        lvl.code,
        lvl.label,
        lvl.title.ru,
        lvl.title.uk,
        lvl.title.en,
        lvl.canDo.ru,
        lvl.canDo.uk,
        lvl.canDo.en,
        lvl.summary.ru,
        lvl.summary.uk,
        lvl.summary.en,
        lvl.accentGradient,
        lvl.sortOrder
      );
    }

    // 2. Seed Lexicon (283 starter + specialized extended bases)
    if (existingLex.c < STARTER_VOCAB_ENTRIES.length + EXTENDED_LEXICON_ENTRIES.length) {
      const insertLex = db.prepare(`
        INSERT OR IGNORE INTO lexicon_entries (
          id, english, translation_ru, translation_uk, ipa, cefr, kind, pos,
          categories_json, meanings_json, example_en, example_ru, example_uk,
          collocations_json, synonyms_json, antonyms_json, word_forms_json,
          usage_note_ru, usage_note_uk, usage_note_en,
          common_mistake_ru, common_mistake_uk, common_mistake_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const merged = [
        ...STARTER_VOCAB_ENTRIES.map(starterToLexicon),
        ...EXTENDED_LEXICON_ENTRIES,
      ];
      for (const item of merged) {
        insertLex.run(
          item.id,
          item.english,
          item.translationRu,
          item.translationUk,
          item.ipa,
          item.cefr,
          item.kind,
          item.pos,
          JSON.stringify(item.categories),
          JSON.stringify(item.meanings),
          item.exampleEn,
          item.exampleRu,
          item.exampleUk,
          JSON.stringify(item.collocations),
          JSON.stringify(item.synonyms),
          JSON.stringify(item.antonyms),
          JSON.stringify(item.wordForms),
          item.usageNote.ru,
          item.usageNote.uk,
          item.usageNote.en,
          item.commonMistake?.ru ?? null,
          item.commonMistake?.uk ?? null,
          item.commonMistake?.en ?? null
        );
      }
    }

    // 3. Seed Grammar Reference Library
    if (existingGrammar.c < GRAMMAR_LIBRARY.length) {
      const insertGrammar = db.prepare(`
        INSERT OR REPLACE INTO grammar_topics (
          id, cefr, category, title_ru, title_uk, title_en,
          explanation_ru, explanation_uk, explanation_en,
          formula, affirmative, negative, question, examples_json,
          comparison_ru, comparison_uk, comparison_en,
          exceptions_ru, exceptions_uk, exceptions_en,
          common_mistakes_json, exercises_json, quiz_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const g of GRAMMAR_LIBRARY) {
        insertGrammar.run(
          g.id,
          g.cefr,
          g.category,
          g.title.ru,
          g.title.uk,
          g.title.en,
          g.explanation.ru,
          g.explanation.uk,
          g.explanation.en,
          g.formula,
          g.affirmative,
          g.negative,
          g.question,
          JSON.stringify(g.examples),
          g.comparison.ru,
          g.comparison.uk,
          g.comparison.en,
          g.exceptions.ru,
          g.exceptions.uk,
          g.exceptions.en,
          JSON.stringify(g.commonMistakes),
          JSON.stringify(g.exercises),
          JSON.stringify(g.quiz)
        );
      }
    }

    // 4. Seed 84 Modules & 672 Lessons (preserving any user-generated lessons already stored!)
    if (existingLessons.c < 672) {
      const insertModule = db.prepare(`
        INSERT OR REPLACE INTO modules (
          id, level_code, module_number, theme_slug,
          title_ru, title_uk, title_en,
          can_do_ru, can_do_uk, can_do_en,
          grammar_focus, grammar_topic_id, vocab_tag, prereq_module_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertLesson = db.prepare(`
        INSERT OR IGNORE INTO lessons (
          id, module_id, level_code, lesson_number, global_order, archetype,
          title_ru, title_uk, title_en,
          objective_ru, objective_uk, objective_en,
          summary_ru, summary_uk, summary_en,
          estimated_minutes, status, prev_lesson_id, next_lesson_id,
          grammar_topic_id, grammar_title_ru, grammar_title_uk, grammar_title_en,
          grammar_rule_ru, grammar_rule_uk, grammar_rule_en,
          grammar_examples_json, pedagogy_json, vocab_ids_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const linkVocab = db.prepare(
        'INSERT OR IGNORE INTO lesson_vocab_links (lesson_id, lexicon_id) VALUES (?, ?)'
      );

      // Build flat lesson list first so prev_lesson_id / next_lesson_id are exact across all 672 lessons!
      const flatLessonIds: string[] = [];
      for (const mod of ALL_MODULE_BLUEPRINTS) {
        for (let lNum = 1; lNum <= mod.lessonTopics.length; lNum += 1) {
          flatLessonIds.push(`${mod.code}-l${lNum}`);
        }
      }

      let globalIdx = 0;
      ALL_MODULE_BLUEPRINTS.forEach((mod, modIdx) => {
        const prereq = modIdx > 0 ? ALL_MODULE_BLUEPRINTS[modIdx - 1].code : null;
        insertModule.run(
          mod.code,
          mod.levelCode,
          mod.moduleNumber,
          mod.themeSlug,
          mod.title.ru,
          mod.title.uk,
          mod.title.en,
          mod.canDo.ru,
          mod.canDo.uk,
          mod.canDo.en,
          mod.grammarFocus,
          mod.grammarTopicId,
          mod.vocabTag,
          prereq
        );

        mod.lessonTopics.forEach((topic, tIdx) => {
          const lessonNumber = tIdx + 1;
          const lessonId = flatLessonIds[globalIdx];
          const prevId = globalIdx > 0 ? flatLessonIds[globalIdx - 1] : null;
          const nextId =
            globalIdx + 1 < flatLessonIds.length ? flatLessonIds[globalIdx + 1] : null;
          const mappedUnitId = mod.authoredUnitMap?.[lessonNumber];
          const authoredUnit = mappedUnitId ? unitById.get(mappedUnitId) : undefined;
          const authoredPack = mappedUnitId ? UNIT_PEDAGOGY[mappedUnitId] : undefined;

          const status: LessonContentStatus = authoredUnit && authoredPack ? 'authored' : 'syllabus';
          const estMin =
            authoredUnit?.estimatedMinutes ??
            (topic.archetype === 'test' ? 10 : topic.archetype === 'review' ? 7 : 6);

          insertLesson.run(
            lessonId,
            mod.code,
            mod.levelCode,
            lessonNumber,
            globalIdx + 1,
            authoredUnit?.archetype ?? topic.archetype,
            authoredUnit?.title.ru ?? topic.ru,
            authoredUnit?.title.uk ?? topic.uk,
            authoredUnit?.title.en ?? topic.en,
            mod.canDo.ru,
            mod.canDo.uk,
            mod.canDo.en,
            authoredUnit?.summary.ru ??
              `Практика по теме «${mod.title.ru}» (${mod.grammarFocus}).`,
            authoredUnit?.summary.uk ??
              `Практика з теми «${mod.title.uk}» (${mod.grammarFocus}).`,
            authoredUnit?.summary.en ??
              `Focused ${topic.archetype} practice on ${mod.title.en} (${mod.grammarFocus}).`,
            estMin,
            status,
            prevId,
            nextId,
            mod.grammarTopicId,
            authoredUnit?.grammarTitle.ru ?? mod.grammarFocus,
            authoredUnit?.grammarTitle.uk ?? mod.grammarFocus,
            authoredUnit?.grammarTitle.en ?? mod.grammarFocus,
            authoredUnit?.grammarRule.ru ?? null,
            authoredUnit?.grammarRule.uk ?? null,
            authoredUnit?.grammarRule.en ?? null,
            authoredUnit ? JSON.stringify(authoredUnit.grammarExamples) : null,
            authoredPack ? JSON.stringify(authoredPack) : null,
            authoredUnit ? JSON.stringify(authoredUnit.vocabIds) : '[]',
            nowIso
          );

          if (authoredUnit) {
            for (const vid of authoredUnit.vocabIds) {
              linkVocab.run(lessonId, vid);
            }
          }

          globalIdx += 1;
        });
      });
    }

    // 5. Seed 23 Courses
    if (existingCourses.c < COURSES_CATALOG.length) {
      const insertCourse = db.prepare(`
        INSERT OR REPLACE INTO courses (
          id, slug, category,
          title_ru, title_uk, title_en,
          subtitle_ru, subtitle_uk, subtitle_en,
          cefr_from, cefr_to, estimated_hours, accent_gradient, icon_name,
          module_ids_json, grammar_ids_json, vocab_categories_json,
          story_ids_json, exam_ids_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertCourseModule = db.prepare(
        'INSERT OR IGNORE INTO course_modules (course_id, module_id, sort_order) VALUES (?, ?, ?)'
      );
      for (const c of COURSES_CATALOG) {
        insertCourse.run(
          c.id,
          c.slug,
          c.category,
          c.title.ru,
          c.title.uk,
          c.title.en,
          c.subtitle.ru,
          c.subtitle.uk,
          c.subtitle.en,
          c.cefrFrom,
          c.cefrTo,
          c.estimatedHours,
          c.accentGradient,
          c.iconName,
          JSON.stringify(c.moduleIds),
          JSON.stringify(c.grammarIds),
          JSON.stringify(c.vocabCategories),
          JSON.stringify(c.storyIds),
          JSON.stringify(c.examIds)
        );
        c.moduleIds.forEach((mid, i) => insertCourseModule.run(c.id, mid, i + 1));
      }
    }

    // 6. Seed Reading Library (idempotent)
    const existingReading = (
      db.prepare('SELECT COUNT(*) as c FROM reading_materials').get() as { c: number }
    ).c;
    if (existingReading < READING_LIBRARY.length) {
      const insertReading = db.prepare(`
        INSERT OR REPLACE INTO reading_materials (
          id, cefr, genre, topic_tag,
          title_ru, title_uk, title_en,
          author_note, license_type, estimated_minutes, word_count,
          paragraphs_en_json, paragraphs_ru_json, paragraphs_uk_json,
          glossary_json, questions_json,
          retell_prompt_ru, retell_prompt_uk, retell_prompt_en,
          writing_prompt_ru, writing_prompt_uk, writing_prompt_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const r of READING_LIBRARY) {
        insertReading.run(
          r.id,
          r.cefr,
          r.genre,
          r.topicTag,
          r.title.ru,
          r.title.uk,
          r.title.en,
          r.authorNote,
          r.licenseType,
          r.estimatedMinutes,
          r.wordCount,
          JSON.stringify(r.paragraphsEn),
          JSON.stringify(r.paragraphsRu),
          JSON.stringify(r.paragraphsUk),
          JSON.stringify(r.glossary),
          JSON.stringify(r.questions),
          r.retellPrompt.ru,
          r.retellPrompt.uk,
          r.retellPrompt.en,
          r.writingPrompt.ru,
          r.writingPrompt.uk,
          r.writingPrompt.en
        );
      }
    }

    // 7. Seed Listening Library (idempotent)
    const existingListening = (
      db.prepare('SELECT COUNT(*) as c FROM listening_materials').get() as { c: number }
    ).c;
    if (existingListening < LISTENING_LIBRARY.length) {
      const insertListening = db.prepare(`
        INSERT OR REPLACE INTO listening_materials (
          id, cefr, format, accent,
          title_ru, title_uk, title_en,
          summary_ru, summary_uk, summary_en,
          duration_sec, segments_json, hard_words_json, questions_json, dictation_sentence
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const l of LISTENING_LIBRARY) {
        insertListening.run(
          l.id,
          l.cefr,
          l.format,
          l.accent,
          l.title.ru,
          l.title.uk,
          l.title.en,
          l.summary.ru,
          l.summary.uk,
          l.summary.en,
          l.durationSec,
          JSON.stringify(l.segments),
          JSON.stringify(l.hardWords),
          JSON.stringify(l.questions),
          l.dictationSentence
        );
      }
    }

    // 8. Seed Video Specs Catalog (idempotent, honest pipeline_ready specs)
    const existingVideos = (
      db.prepare('SELECT COUNT(*) as c FROM video_specs').get() as { c: number }
    ).c;
    if (existingVideos < VIDEO_CATALOG.length) {
      const insertVideo = db.prepare(`
        INSERT OR REPLACE INTO video_specs (
          id, cefr, type,
          title_ru, title_uk, title_en,
          summary_ru, summary_uk, summary_en,
          duration_sec, accent, status, stream_url,
          integration_note_ru, integration_note_uk, integration_note_en,
          pre_watch_task_ru, pre_watch_task_uk, pre_watch_task_en,
          while_watch_check_json,
          post_watch_prompt_ru, post_watch_prompt_uk, post_watch_prompt_en,
          key_lines_json, vocab_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const v of VIDEO_CATALOG) {
        insertVideo.run(
          v.id,
          v.cefr,
          v.type,
          v.title.ru,
          v.title.uk,
          v.title.en,
          v.summary.ru,
          v.summary.uk,
          v.summary.en,
          v.durationSec,
          v.accent,
          v.status,
          v.streamUrl,
          v.integrationNote.ru,
          v.integrationNote.uk,
          v.integrationNote.en,
          v.preWatchTask.ru,
          v.preWatchTask.uk,
          v.preWatchTask.en,
          JSON.stringify(v.whileWatchCheck),
          v.postWatchPrompt.ru,
          v.postWatchPrompt.uk,
          v.postWatchPrompt.en,
          JSON.stringify(v.keyLines),
          JSON.stringify(v.vocab)
        );
      }
    }

    // 9. Idempotent content quality refresh for persisted SQLite DBs
    const hasTemplateExamples = (
      db
        .prepare("SELECT COUNT(*) as c FROM lexicon_entries WHERE example_en LIKE 'Try using %'")
        .get() as { c: number }
    ).c;
    if (hasTemplateExamples > 0) {
      const updateExample = db.prepare(
        'UPDATE lexicon_entries SET example_en = ?, example_ru = ?, example_uk = ? WHERE id = ?'
      );
      const merged = [
        ...STARTER_VOCAB_ENTRIES.map(starterToLexicon),
        ...EXTENDED_LEXICON_ENTRIES,
      ];
      for (const item of merged) {
        updateExample.run(item.exampleEn, item.exampleRu, item.exampleUk, item.id);
      }
    }

    db.prepare(
      "UPDATE modules SET grammar_focus = 'Polite greetings & introductions' WHERE theme_slug = 'greetings' AND grammar_focus = 'Verb to be basics'"
    ).run();

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getEcosystemDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  createSchema(db);
  seedIfNeeded(db);
  dbInstance = db;
  return db;
}

function rowToLexicon(row: Record<string, unknown>): LexiconEntryRecord {
  const cmRu = row.common_mistake_ru as string | null;
  const cmUk = row.common_mistake_uk as string | null;
  const cmEn = row.common_mistake_en as string | null;
  return {
    id: String(row.id),
    english: String(row.english),
    translationRu: String(row.translation_ru),
    translationUk: String(row.translation_uk),
    ipa: String(row.ipa),
    cefr: row.cefr as CefrLevel,
    kind: row.kind as LexiconEntryRecord['kind'],
    pos: row.pos as LexiconEntryRecord['pos'],
    categories: JSON.parse(String(row.categories_json || '[]')),
    meanings: JSON.parse(String(row.meanings_json || '[]')),
    exampleEn: String(row.example_en || ''),
    exampleRu: String(row.example_ru || ''),
    exampleUk: String(row.example_uk || ''),
    collocations: JSON.parse(String(row.collocations_json || '[]')),
    synonyms: JSON.parse(String(row.synonyms_json || '[]')),
    antonyms: JSON.parse(String(row.antonyms_json || '[]')),
    wordForms: JSON.parse(String(row.word_forms_json || '[]')),
    usageNote: {
      ru: String(row.usage_note_ru || ''),
      uk: String(row.usage_note_uk || ''),
      en: String(row.usage_note_en || ''),
    },
    commonMistake:
      cmRu || cmUk || cmEn
        ? { ru: cmRu || '', uk: cmUk || '', en: cmEn || '' }
        : null,
  };
}

function rowToGrammar(row: Record<string, unknown>): GrammarTopicRecord {
  return {
    id: String(row.id),
    cefr: row.cefr as CurriculumLevel,
    category: row.category as GrammarCategory,
    title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
    explanation: {
      ru: String(row.explanation_ru),
      uk: String(row.explanation_uk),
      en: String(row.explanation_en),
    },
    formula: String(row.formula),
    affirmative: String(row.affirmative),
    negative: String(row.negative),
    question: String(row.question),
    examples: JSON.parse(String(row.examples_json || '[]')),
    comparison: {
      ru: String(row.comparison_ru),
      uk: String(row.comparison_uk),
      en: String(row.comparison_en),
    },
    exceptions: {
      ru: String(row.exceptions_ru),
      uk: String(row.exceptions_uk),
      en: String(row.exceptions_en),
    },
    commonMistakes: JSON.parse(String(row.common_mistakes_json || '[]')),
    exercises: JSON.parse(String(row.exercises_json || '[]')),
    quiz: JSON.parse(String(row.quiz_json || '[]')),
  };
}

function rowToLessonSummary(row: Record<string, unknown>): LessonSummaryRecord {
  return {
    id: String(row.id),
    moduleId: String(row.module_id),
    levelCode: row.level_code as CurriculumLevel,
    lessonNumber: Number(row.lesson_number),
    globalOrder: Number(row.global_order),
    archetype: row.archetype as EcosystemLessonArchetype,
    title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
    objective: {
      ru: String(row.objective_ru),
      uk: String(row.objective_uk),
      en: String(row.objective_en),
    },
    summary: {
      ru: String(row.summary_ru),
      uk: String(row.summary_uk),
      en: String(row.summary_en),
    },
    estimatedMinutes: Number(row.estimated_minutes),
    status: row.status as LessonContentStatus,
    prevLessonId: (row.prev_lesson_id as string | null) ?? null,
    nextLessonId: (row.next_lesson_id as string | null) ?? null,
    grammarTopicId: (row.grammar_topic_id as string | null) ?? null,
  };
}

function rowToCourse(row: Record<string, unknown>): CourseRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    category: row.category as CourseCategory,
    title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
    subtitle: {
      ru: String(row.subtitle_ru),
      uk: String(row.subtitle_uk),
      en: String(row.subtitle_en),
    },
    cefrFrom: row.cefr_from as CurriculumLevel,
    cefrTo: row.cefr_to as CefrLevel,
    estimatedHours: Number(row.estimated_hours),
    accentGradient: String(row.accent_gradient),
    iconName: String(row.icon_name),
    moduleIds: JSON.parse(String(row.module_ids_json || '[]')),
    grammarIds: JSON.parse(String(row.grammar_ids_json || '[]')),
    vocabCategories: JSON.parse(String(row.vocab_categories_json || '[]')),
    storyIds: JSON.parse(String(row.story_ids_json || '[]')),
    examIds: JSON.parse(String(row.exam_ids_json || '[]')),
  };
}

export function getEcosystemOverview(): EcosystemOverview {
  const db = getEcosystemDb();
  const levelsCount = (db.prepare('SELECT COUNT(*) as c FROM levels').get() as { c: number }).c;
  const modulesCount = (db.prepare('SELECT COUNT(*) as c FROM modules').get() as { c: number }).c;
  const lessonsCount = (db.prepare('SELECT COUNT(*) as c FROM lessons').get() as { c: number }).c;
  const authoredLessonsCount = (
    db.prepare("SELECT COUNT(*) as c FROM lessons WHERE status = 'authored'").get() as { c: number }
  ).c;
  const generatedLessonsCount = (
    db.prepare("SELECT COUNT(*) as c FROM lessons WHERE status = 'generated'").get() as { c: number }
  ).c;
  const coursesCount = (db.prepare('SELECT COUNT(*) as c FROM courses').get() as { c: number }).c;
  const grammarTopicsCount = (
    db.prepare('SELECT COUNT(*) as c FROM grammar_topics').get() as { c: number }
  ).c;
  const lexRows = db.prepare('SELECT categories_json FROM lexicon_entries').all() as {
    categories_json: string;
  }[];
  const categoryCounts = ALL_LEXICON_CATEGORIES.reduce(
    (acc, cat) => ({ ...acc, [cat]: 0 }),
    {} as Record<LexiconCategory, number>
  );
  for (const r of lexRows) {
    const cats = JSON.parse(r.categories_json || '[]') as LexiconCategory[];
    for (const c of cats) {
      if (c in categoryCounts) categoryCounts[c] += 1;
    }
  }
  const readingCount = (
    db.prepare('SELECT COUNT(*) as c FROM reading_materials').get() as { c: number }
  ).c;
  const listeningCount = (
    db.prepare('SELECT COUNT(*) as c FROM listening_materials').get() as { c: number }
  ).c;
  const videoSpecsCount = (
    db.prepare('SELECT COUNT(*) as c FROM video_specs').get() as { c: number }
  ).c;
  const openErrorsCount = (
    db.prepare('SELECT COUNT(*) as c FROM user_errors WHERE resolved = 0').get() as { c: number }
  ).c;
  return {
    levelsCount,
    modulesCount,
    lessonsCount,
    authoredLessonsCount,
    generatedLessonsCount,
    coursesCount,
    grammarTopicsCount,
    lexiconCount: lexRows.length,
    categoryCounts,
    storiesCount: INTERACTIVE_STORIES.length,
    examsCount: EXAM_VARIANTS.length,
    readingCount,
    listeningCount,
    videoSpecsCount,
    openErrorsCount,
  };
}

export function getLevelsFromDb(): LevelRecord[] {
  const db = getEcosystemDb();
  const rows = db.prepare('SELECT * FROM levels ORDER BY sort_order ASC').all() as Record<
    string,
    unknown
  >[];
  return rows.map((row) => {
    const code = String(row.code) as CurriculumLevel;
    const modCount = (
      db.prepare('SELECT COUNT(*) as c FROM modules WHERE level_code = ?').get(code) as {
        c: number;
      }
    ).c;
    const lesCount = (
      db.prepare('SELECT COUNT(*) as c FROM lessons WHERE level_code = ?').get(code) as {
        c: number;
      }
    ).c;
    const authCount = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM lessons WHERE level_code = ? AND status IN ('authored','generated')"
        )
        .get(code) as { c: number }
    ).c;
    return {
      code,
      label: String(row.label),
      title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
      canDo: { ru: String(row.can_do_ru), uk: String(row.can_do_uk), en: String(row.can_do_en) },
      summary: {
        ru: String(row.summary_ru),
        uk: String(row.summary_uk),
        en: String(row.summary_en),
      },
      accentGradient: String(row.accent_gradient),
      sortOrder: Number(row.sort_order),
      moduleCount: modCount,
      lessonCount: lesCount,
      authoredCount: authCount,
    };
  });
}

export function getModulesFromDb(levelCode?: CurriculumLevel): ModuleRecord[] {
  const db = getEcosystemDb();
  const modRows = (
    levelCode
      ? db
          .prepare('SELECT * FROM modules WHERE level_code = ? ORDER BY module_number ASC')
          .all(levelCode)
      : db.prepare('SELECT * FROM modules ORDER BY level_code ASC, module_number ASC').all()
  ) as Record<string, unknown>[];

  const lessonStmt = db.prepare(
    'SELECT * FROM lessons WHERE module_id = ? ORDER BY lesson_number ASC'
  );
  return modRows.map((row) => {
    const modId = String(row.id);
    const lRows = lessonStmt.all(modId) as Record<string, unknown>[];
    return {
      id: modId,
      levelCode: row.level_code as CurriculumLevel,
      moduleNumber: Number(row.module_number),
      title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
      canDo: { ru: String(row.can_do_ru), uk: String(row.can_do_uk), en: String(row.can_do_en) },
      themeSlug: String(row.theme_slug),
      grammarFocus: String(row.grammar_focus),
      vocabTag: row.vocab_tag as LexiconCategory,
      prereqModuleId: (row.prereq_module_id as string | null) ?? null,
      lessons: lRows.map(rowToLessonSummary),
    };
  });
}

export function getFullLessonFromDb(lessonId: string): FullLessonRecord | null {
  const db = getEcosystemDb();
  const row = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  const summary = rowToLessonSummary(row);
  const vocabIds = JSON.parse(String(row.vocab_ids_json || '[]')) as string[];
  const vocabItems: LexiconEntryRecord[] = [];
  if (vocabIds.length > 0) {
    const placeholders = vocabIds.map(() => '?').join(',');
    const lexRows = db
      .prepare(`SELECT * FROM lexicon_entries WHERE id IN (${placeholders})`)
      .all(...vocabIds) as Record<string, unknown>[];
    const byId = new Map(lexRows.map((r) => [String(r.id), rowToLexicon(r)]));
    for (const vid of vocabIds) {
      const found = byId.get(vid);
      if (found) vocabItems.push(found);
    }
  }

  return {
    ...summary,
    grammarTitle: {
      ru: String(row.grammar_title_ru || ''),
      uk: String(row.grammar_title_uk || ''),
      en: String(row.grammar_title_en || ''),
    },
    grammarRule: {
      ru: String(row.grammar_rule_ru || ''),
      uk: String(row.grammar_rule_uk || ''),
      en: String(row.grammar_rule_en || ''),
    },
    grammarExamples: row.grammar_examples_json
      ? JSON.parse(String(row.grammar_examples_json))
      : [],
    vocabIds,
    vocabItems,
    pedagogy: row.pedagogy_json ? (JSON.parse(String(row.pedagogy_json)) as UnitPedagogyPack) : null,
  };
}

export function saveGeneratedLessonToDb(
  lessonId: string,
  payload: {
    grammarTitle: LocalizedText;
    grammarRule: LocalizedText;
    grammarExamples: string[];
    pedagogy: UnitPedagogyPack;
    vocabItems: LexiconEntryRecord[];
  }
): FullLessonRecord | null {
  const db = getEcosystemDb();
  const nowIso = new Date().toISOString();
  const vocabIds = payload.vocabItems.map((v) => v.id);

  db.exec('BEGIN TRANSACTION');
  try {
    const insertLex = db.prepare(`
      INSERT OR REPLACE INTO lexicon_entries (
        id, english, translation_ru, translation_uk, ipa, cefr, kind, pos,
        categories_json, meanings_json, example_en, example_ru, example_uk,
        collocations_json, synonyms_json, antonyms_json, word_forms_json,
        usage_note_ru, usage_note_uk, usage_note_en,
        common_mistake_ru, common_mistake_uk, common_mistake_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const linkVocab = db.prepare(
      'INSERT OR IGNORE INTO lesson_vocab_links (lesson_id, lexicon_id) VALUES (?, ?)'
    );

    for (const item of payload.vocabItems) {
      insertLex.run(
        item.id,
        item.english,
        item.translationRu,
        item.translationUk,
        item.ipa,
        item.cefr,
        item.kind,
        item.pos,
        JSON.stringify(item.categories),
        JSON.stringify(item.meanings),
        item.exampleEn,
        item.exampleRu,
        item.exampleUk,
        JSON.stringify(item.collocations),
        JSON.stringify(item.synonyms),
        JSON.stringify(item.antonyms),
        JSON.stringify(item.wordForms),
        item.usageNote.ru,
        item.usageNote.uk,
        item.usageNote.en,
        item.commonMistake?.ru ?? null,
        item.commonMistake?.uk ?? null,
        item.commonMistake?.en ?? null
      );
      linkVocab.run(lessonId, item.id);
    }

    db.prepare(`
      UPDATE lessons SET
        status = 'generated',
        grammar_title_ru = ?,
        grammar_title_uk = ?,
        grammar_title_en = ?,
        grammar_rule_ru = ?,
        grammar_rule_uk = ?,
        grammar_rule_en = ?,
        grammar_examples_json = ?,
        pedagogy_json = ?,
        vocab_ids_json = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      payload.grammarTitle.ru,
      payload.grammarTitle.uk,
      payload.grammarTitle.en,
      payload.grammarRule.ru,
      payload.grammarRule.uk,
      payload.grammarRule.en,
      JSON.stringify(payload.grammarExamples),
      JSON.stringify(payload.pedagogy),
      JSON.stringify(vocabIds),
      nowIso,
      lessonId
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return getFullLessonFromDb(lessonId);
}

export function getCoursesFromDb(category?: CourseCategory): CourseRecord[] {
  const db = getEcosystemDb();
  const rows = (
    category
      ? db.prepare('SELECT * FROM courses WHERE category = ?').all(category)
      : db.prepare('SELECT * FROM courses').all()
  ) as Record<string, unknown>[];
  return rows.map(rowToCourse);
}

export function getCourseDetailFromDb(courseId: string) {
  const db = getEcosystemDb();
  const row = db
    .prepare('SELECT * FROM courses WHERE id = ? OR slug = ?')
    .get(courseId, courseId) as Record<string, unknown> | undefined;
  if (!row) return null;
  const course = rowToCourse(row);

  const allMods = getModulesFromDb();
  const modMap = new Map(allMods.map((m) => [m.id, m]));
  const modules = course.moduleIds.map((id) => modMap.get(id)).filter(Boolean);

  const allGrammar = getGrammarTopicsFromDb();
  const gMap = new Map(allGrammar.map((g) => [g.id, g]));
  const grammarTopics = course.grammarIds.map((id) => gMap.get(id)).filter(Boolean);

  return { course, modules, grammarTopics };
}

export function getGrammarTopicsFromDb(opts?: {
  level?: CurriculumLevel;
  category?: GrammarCategory;
  query?: string;
}): GrammarTopicRecord[] {
  const db = getEcosystemDb();
  const clauses: string[] = [];
  const params: string[] = [];
  if (opts?.level) {
    clauses.push('cefr = ?');
    params.push(opts.level);
  }
  if (opts?.category) {
    clauses.push('category = ?');
    params.push(opts.category);
  }
  if (opts?.query && opts.query.trim()) {
    const like = `%${opts.query.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(title_ru) LIKE ? OR LOWER(title_uk) LIKE ? OR LOWER(title_en) LIKE ? OR LOWER(explanation_en) LIKE ?)'
    );
    params.push(like, like, like, like);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM grammar_topics ${where}`)
    .all(...params) as Record<string, unknown>[];
  return rows.map(rowToGrammar);
}

export function getGrammarTopicByIdFromDb(id: string): GrammarTopicRecord | null {
  const db = getEcosystemDb();
  const row = db.prepare('SELECT * FROM grammar_topics WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  const topic = rowToGrammar(row);
  const linkedRows = db
    .prepare('SELECT id FROM lessons WHERE grammar_topic_id = ? LIMIT 8')
    .all(id) as { id: string }[];
  return { ...topic, linkedLessonIds: linkedRows.map((r) => r.id) };
}

export function queryLexiconFromDb(opts?: {
  category?: LexiconCategory;
  cefr?: CefrLevel;
  query?: string;
  limit?: number;
}): { items: LexiconEntryRecord[]; total: number } {
  const db = getEcosystemDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (opts?.cefr) {
    clauses.push('cefr = ?');
    params.push(opts.cefr);
  }
  if (opts?.category) {
    clauses.push('categories_json LIKE ?');
    params.push(`%"${opts.category}"%`);
  }
  if (opts?.query && opts.query.trim()) {
    const like = `%${opts.query.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(english) LIKE ? OR LOWER(translation_ru) LIKE ? OR LOWER(translation_uk) LIKE ?)'
    );
    params.push(like, like, like);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = (
    db.prepare(`SELECT COUNT(*) as c FROM lexicon_entries ${where}`).get(...params) as {
      c: number;
    }
  ).c;
  const limit = Math.max(1, Math.min(200, opts?.limit ?? 80));
  const rows = db
    .prepare(`SELECT * FROM lexicon_entries ${where} ORDER BY cefr ASC, english ASC LIMIT ?`)
    .all(...params, limit) as Record<string, unknown>[];
  return { items: rows.map(rowToLexicon), total };
}

function rowToReading(row: Record<string, unknown>): ReadingMaterialRecord {
  return {
    id: String(row.id),
    cefr: row.cefr as CurriculumLevel,
    genre: row.genre as ReadingGenre,
    topicTag: String(row.topic_tag),
    title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
    authorNote: String(row.author_note),
    licenseType: row.license_type === 'public_domain' ? 'public_domain' : 'original',
    estimatedMinutes: Number(row.estimated_minutes),
    wordCount: Number(row.word_count),
    paragraphsEn: JSON.parse(String(row.paragraphs_en_json || '[]')),
    paragraphsRu: JSON.parse(String(row.paragraphs_ru_json || '[]')),
    paragraphsUk: JSON.parse(String(row.paragraphs_uk_json || '[]')),
    glossary: JSON.parse(String(row.glossary_json || '[]')),
    questions: JSON.parse(String(row.questions_json || '[]')),
    retellPrompt: {
      ru: String(row.retell_prompt_ru),
      uk: String(row.retell_prompt_uk),
      en: String(row.retell_prompt_en),
    },
    writingPrompt: {
      ru: String(row.writing_prompt_ru),
      uk: String(row.writing_prompt_uk),
      en: String(row.writing_prompt_en),
    },
  };
}

export function getReadingMaterialsFromDb(opts?: {
  level?: CurriculumLevel;
  genre?: ReadingGenre;
  query?: string;
}): ReadingMaterialRecord[] {
  const db = getEcosystemDb();
  const clauses: string[] = [];
  const params: string[] = [];
  if (opts?.level) {
    clauses.push('cefr = ?');
    params.push(opts.level);
  }
  if (opts?.genre) {
    clauses.push('genre = ?');
    params.push(opts.genre);
  }
  if (opts?.query && opts.query.trim()) {
    const like = `%${opts.query.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(title_ru) LIKE ? OR LOWER(title_uk) LIKE ? OR LOWER(title_en) LIKE ? OR LOWER(topic_tag) LIKE ?)'
    );
    params.push(like, like, like, like);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM reading_materials ${where} ORDER BY cefr ASC, title_en ASC`)
    .all(...params) as Record<string, unknown>[];
  return rows.map(rowToReading);
}

export function getReadingMaterialByIdFromDb(id: string): ReadingMaterialRecord | null {
  const db = getEcosystemDb();
  const row = db.prepare('SELECT * FROM reading_materials WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToReading(row) : null;
}

function rowToListening(row: Record<string, unknown>): ListeningMaterialRecord {
  return {
    id: String(row.id),
    cefr: row.cefr as CurriculumLevel,
    format: row.format as ListeningFormat,
    accent: row.accent === 'en-US' ? 'en-US' : 'en-GB',
    title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
    summary: {
      ru: String(row.summary_ru),
      uk: String(row.summary_uk),
      en: String(row.summary_en),
    },
    durationSec: Number(row.duration_sec),
    segments: JSON.parse(String(row.segments_json || '[]')),
    hardWords: JSON.parse(String(row.hard_words_json || '[]')),
    questions: JSON.parse(String(row.questions_json || '[]')),
    dictationSentence: String(row.dictation_sentence),
  };
}

export function getListeningMaterialsFromDb(opts?: {
  level?: CurriculumLevel;
  format?: ListeningFormat;
  accent?: 'en-GB' | 'en-US';
  query?: string;
}): ListeningMaterialRecord[] {
  const db = getEcosystemDb();
  const clauses: string[] = [];
  const params: string[] = [];
  if (opts?.level) {
    clauses.push('cefr = ?');
    params.push(opts.level);
  }
  if (opts?.format) {
    clauses.push('format = ?');
    params.push(opts.format);
  }
  if (opts?.accent) {
    clauses.push('accent = ?');
    params.push(opts.accent);
  }
  if (opts?.query && opts.query.trim()) {
    const like = `%${opts.query.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(title_ru) LIKE ? OR LOWER(title_uk) LIKE ? OR LOWER(title_en) LIKE ? OR LOWER(summary_en) LIKE ?)'
    );
    params.push(like, like, like, like);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM listening_materials ${where} ORDER BY cefr ASC, duration_sec ASC`)
    .all(...params) as Record<string, unknown>[];
  return rows.map(rowToListening);
}

export function getListeningMaterialByIdFromDb(id: string): ListeningMaterialRecord | null {
  const db = getEcosystemDb();
  const row = db.prepare('SELECT * FROM listening_materials WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToListening(row) : null;
}

function rowToVideoSpec(row: Record<string, unknown>): VideoLessonSpec {
  return {
    id: String(row.id),
    cefr: row.cefr as CurriculumLevel,
    type: row.type as VideoLessonType,
    title: { ru: String(row.title_ru), uk: String(row.title_uk), en: String(row.title_en) },
    summary: {
      ru: String(row.summary_ru),
      uk: String(row.summary_uk),
      en: String(row.summary_en),
    },
    durationSec: Number(row.duration_sec),
    accent: row.accent === 'en-US' ? 'en-US' : 'en-GB',
    status: (row.status as VideoLessonSpec['status']) || 'scenario_ready',
    streamUrl: (row.stream_url as string | null) ?? null,
    integrationNote: {
      ru: String(row.integration_note_ru),
      uk: String(row.integration_note_uk),
      en: String(row.integration_note_en),
    },
    preWatchTask: {
      ru: String(row.pre_watch_task_ru),
      uk: String(row.pre_watch_task_uk),
      en: String(row.pre_watch_task_en),
    },
    whileWatchCheck: JSON.parse(String(row.while_watch_check_json || '{}')),
    postWatchPrompt: {
      ru: String(row.post_watch_prompt_ru),
      uk: String(row.post_watch_prompt_uk),
      en: String(row.post_watch_prompt_en),
    },
    keyLines: JSON.parse(String(row.key_lines_json || '[]')),
    vocab: JSON.parse(String(row.vocab_json || '[]')),
  };
}

export function getVideoSpecsFromDb(opts?: {
  level?: CurriculumLevel;
  type?: VideoLessonType;
}): VideoLessonSpec[] {
  const db = getEcosystemDb();
  const clauses: string[] = [];
  const params: string[] = [];
  if (opts?.level) {
    clauses.push('cefr = ?');
    params.push(opts.level);
  }
  if (opts?.type) {
    clauses.push('type = ?');
    params.push(opts.type);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM video_specs ${where} ORDER BY cefr ASC, title_en ASC`)
    .all(...params) as Record<string, unknown>[];
  return rows.map(rowToVideoSpec);
}

function rowToUserError(row: Record<string, unknown>): UserErrorRecord {
  return {
    id: String(row.id),
    sourceType: row.source_type as UserErrorRecord['sourceType'],
    sourceId: String(row.source_id),
    cefr: row.cefr as CurriculumLevel,
    prompt: String(row.prompt),
    userAnswer: String(row.user_answer),
    correctAnswer: String(row.correct_answer),
    explanation: String(row.explanation),
    resolved: Number(row.resolved) === 1,
    attempts: Number(row.attempts),
    createdAt: String(row.created_at),
  };
}

export function getUserErrorsFromDb(resolved?: boolean): UserErrorRecord[] {
  const db = getEcosystemDb();
  const rows = (
    typeof resolved === 'boolean'
      ? db
          .prepare('SELECT * FROM user_errors WHERE resolved = ? ORDER BY created_at DESC LIMIT 120')
          .all(resolved ? 1 : 0)
      : db.prepare('SELECT * FROM user_errors ORDER BY resolved ASC, created_at DESC LIMIT 120').all()
  ) as Record<string, unknown>[];
  return rows.map(rowToUserError);
}

export function recordUserErrorInDb(input: {
  sourceType: UserErrorRecord['sourceType'];
  sourceId: string;
  cefr: CurriculumLevel;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
}): UserErrorRecord {
  const db = getEcosystemDb();
  const nowIso = new Date().toISOString();
  const existing = db
    .prepare(
      'SELECT * FROM user_errors WHERE source_type = ? AND source_id = ? AND prompt = ? AND resolved = 0 LIMIT 1'
    )
    .get(input.sourceType, input.sourceId, input.prompt) as Record<string, unknown> | undefined;

  if (existing) {
    const nextAttempts = Number(existing.attempts) + 1;
    db.prepare(
      'UPDATE user_errors SET user_answer = ?, attempts = ?, created_at = ? WHERE id = ?'
    ).run(input.userAnswer, nextAttempts, nowIso, String(existing.id));
    const updated = db
      .prepare('SELECT * FROM user_errors WHERE id = ?')
      .get(String(existing.id)) as Record<string, unknown>;
    return rowToUserError(updated);
  }

  const id = `err_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(`
    INSERT INTO user_errors (
      id, source_type, source_id, cefr, prompt, user_answer, correct_answer, explanation, resolved, attempts, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)
  `).run(
    id,
    input.sourceType,
    input.sourceId,
    input.cefr,
    input.prompt,
    input.userAnswer,
    input.correctAnswer,
    input.explanation,
    nowIso
  );
  const created = db.prepare('SELECT * FROM user_errors WHERE id = ?').get(id) as Record<
    string,
    unknown
  >;
  return rowToUserError(created);
}

export function resolveUserErrorInDb(id: string): UserErrorRecord | null {
  const db = getEcosystemDb();
  const info = db.prepare('UPDATE user_errors SET resolved = 1 WHERE id = ?').run(id);
  if (!info.changes) return null;
  const row = db.prepare('SELECT * FROM user_errors WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToUserError(row) : null;
}

export function recordLearningEventInDb(input: {
  eventType: string;
  entityId?: string | null;
  cefr?: string | null;
  score?: number | null;
  meta?: Record<string, unknown>;
}): { id: string; createdAt: string } {
  const db = getEcosystemDb();
  const id = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO learning_events (id, event_type, entity_id, cefr, score, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    id,
    input.eventType,
    input.entityId ?? null,
    input.cefr ?? null,
    typeof input.score === 'number' && Number.isFinite(input.score) ? input.score : null,
    JSON.stringify(input.meta ?? {}),
    createdAt
  );
  return { id, createdAt };
}

export function getLearningAnalyticsFromDb(): LearningAnalyticsSummary {
  const db = getEcosystemDb();
  const overview = getEcosystemOverview();
  const countRows = db
    .prepare('SELECT event_type, COUNT(*) as c FROM learning_events GROUP BY event_type')
    .all() as { event_type: string; c: number }[];
  const eventsByType: Record<string, number> = {};
  let totalEvents = 0;
  for (const r of countRows) {
    eventsByType[r.event_type] = Number(r.c);
    totalEvents += Number(r.c);
  }
  const recentRows = db
    .prepare('SELECT id, event_type, cefr, score, created_at FROM learning_events ORDER BY created_at DESC LIMIT 12')
    .all() as Record<string, unknown>[];
  const resolvedErrorsCount = (
    db.prepare('SELECT COUNT(*) as c FROM user_errors WHERE resolved = 1').get() as { c: number }
  ).c;
  const tutorTurns = (
    db.prepare("SELECT COUNT(*) as c FROM ai_conversations WHERE role = 'user'").get() as {
      c: number;
    }
  ).c;

  return {
    totalEvents,
    readingCompleted: eventsByType.reading_completed ?? 0,
    listeningCompleted: eventsByType.listening_completed ?? 0,
    writingEvaluated: eventsByType.writing_evaluated ?? 0,
    tutorTurns,
    lessonsCompletedEvents: eventsByType.lesson_completed ?? 0,
    openErrorsCount: overview.openErrorsCount,
    resolvedErrorsCount,
    eventsByType,
    recentEvents: recentRows.map((r) => ({
      id: String(r.id),
      eventType: String(r.event_type),
      cefr: r.cefr ? String(r.cefr) : null,
      score: typeof r.score === 'number' ? r.score : null,
      createdAt: String(r.created_at),
    })),
    contentTotals: {
      levels: overview.levelsCount,
      modules: overview.modulesCount,
      lessonsTotal: overview.lessonsCount,
      lessonsAuthored: overview.authoredLessonsCount,
      lessonsGenerated: overview.generatedLessonsCount,
      courses: overview.coursesCount,
      grammarTopics: overview.grammarTopicsCount,
      lexiconEntries: overview.lexiconCount,
      readingMaterials: overview.readingCount,
      listeningMaterials: overview.listeningCount,
      videoSpecs: overview.videoSpecsCount,
    },
  };
}

export function getAiConversationFromDb(mode: AiTutorMode): AiTutorMessage[] {
  const db = getEcosystemDb();
  const rows = db
    .prepare(
      'SELECT id, role, content, corrections_json, tips_json, created_at FROM ai_conversations WHERE mode = ? ORDER BY created_at ASC LIMIT 80'
    )
    .all(mode) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    role: r.role === 'assistant' ? 'assistant' : 'user',
    content: String(r.content),
    corrections: r.corrections_json
      ? (JSON.parse(String(r.corrections_json)) as AiCorrectionItem[])
      : undefined,
    tips: r.tips_json ? (JSON.parse(String(r.tips_json)) as string[]) : undefined,
    createdAt: String(r.created_at),
  }));
}

export function appendAiConversationMessageInDb(
  mode: AiTutorMode,
  msg: {
    role: 'user' | 'assistant';
    content: string;
    corrections?: AiCorrectionItem[];
    tips?: string[];
  }
): AiTutorMessage {
  const db = getEcosystemDb();
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO ai_conversations (id, mode, role, content, corrections_json, tips_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    mode,
    msg.role,
    msg.content,
    msg.corrections ? JSON.stringify(msg.corrections) : null,
    msg.tips ? JSON.stringify(msg.tips) : null,
    createdAt
  );
  return {
    id,
    role: msg.role,
    content: msg.content,
    corrections: msg.corrections,
    tips: msg.tips,
    createdAt,
  };
}

export function clearAiConversationInDb(mode: AiTutorMode): void {
  const db = getEcosystemDb();
  db.prepare('DELETE FROM ai_conversations WHERE mode = ?').run(mode);
}
