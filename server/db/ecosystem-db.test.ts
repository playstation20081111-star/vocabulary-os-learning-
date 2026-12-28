import assert from 'node:assert/strict';
import test from 'node:test';
import type { LexiconCategory } from '../../src/contracts/ecosystem.ts';
import {
  getCourseDetailFromDb,
  getCoursesFromDb,
  getEcosystemOverview,
  getFullLessonFromDb,
  getGrammarTopicsFromDb,
  getLevelsFromDb,
  getModulesFromDb,
  queryLexiconFromDb,
} from './ecosystem-db.ts';

const ALL_CATEGORIES: LexiconCategory[] = [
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

test('ecosystem SQLite overview matches full syllabus counts', () => {
  const overview = getEcosystemOverview();
  assert.equal(overview.levelsCount, 7, 'expected 7 CEFR levels (Pre-A1..C2)');
  assert.equal(overview.modulesCount, 84, 'expected 84 thematic modules (7 x 12)');
  assert.equal(overview.lessonsCount, 672, 'expected 672 sequenced lessons (84 x 8)');
  assert.equal(overview.authoredLessonsCount, 28, 'expected 28 pre-authored flagship lessons');
  assert.equal(overview.coursesCount, 23, 'expected 23 specialized courses');
  assert.ok(overview.grammarTopicsCount >= 20, `expected >=20 grammar topics, got ${overview.grammarTopicsCount}`);
  assert.ok(overview.lexiconCount >= 300, `expected >=300 lexicon entries, got ${overview.lexiconCount}`);
  for (const cat of ALL_CATEGORIES) {
    assert.ok(overview.categoryCounts[cat] > 0, `lexicon category "${cat}" must be non-empty`);
  }
});

test('all 7 levels have exactly 12 modules and 96 lessons each', () => {
  const levels = getLevelsFromDb();
  assert.deepEqual(
    levels.map((l) => l.code),
    ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  );
  for (const lvl of levels) {
    assert.equal(lvl.moduleCount, 12, `level ${lvl.code} should have 12 modules`);
    assert.equal(lvl.lessonCount, 96, `level ${lvl.code} should have 96 lessons`);
  }
});

test('all 672 lessons form an unbroken prev/next doubly-linked chain', () => {
  const modules = getModulesFromDb();
  const flatLessons = modules.flatMap((m) => m.lessons);
  assert.equal(flatLessons.length, 672);

  // Sort by globalOrder just in case SQL alphabetical level order differs from A0..C2
  flatLessons.sort((a, b) => a.globalOrder - b.globalOrder);
  assert.equal(flatLessons[0].prevLessonId, null);
  assert.equal(flatLessons[flatLessons.length - 1].nextLessonId, null);

  for (let i = 0; i < flatLessons.length; i += 1) {
    assert.equal(flatLessons[i].globalOrder, i + 1);
    if (i > 0) {
      assert.equal(flatLessons[i].prevLessonId, flatLessons[i - 1].id);
    }
    if (i + 1 < flatLessons.length) {
      assert.equal(flatLessons[i].nextLessonId, flatLessons[i + 1].id);
    }
  }
});

test('every module grammarTopicId and course link exists in SQLite', () => {
  const modules = getModulesFromDb();
  const moduleIds = new Set(modules.map((m) => m.id));
  const grammarTopics = getGrammarTopicsFromDb();
  const grammarIds = new Set(grammarTopics.map((g) => g.id));

  for (const m of modules) {
    for (const l of m.lessons) {
      if (l.grammarTopicId) {
        assert.ok(
          grammarIds.has(l.grammarTopicId),
          `lesson ${l.id} references missing grammarTopicId "${l.grammarTopicId}"`
        );
      }
    }
  }

  const courses = getCoursesFromDb();
  assert.equal(courses.length, 23);
  for (const c of courses) {
    for (const mid of c.moduleIds) {
      assert.ok(moduleIds.has(mid), `course ${c.id} references missing module "${mid}"`);
    }
    for (const gid of c.grammarIds) {
      assert.ok(grammarIds.has(gid), `course ${c.id} references missing grammar topic "${gid}"`);
    }
    const detail = getCourseDetailFromDb(c.id);
    assert.ok(detail);
    assert.equal(detail.modules.length, c.moduleIds.length);
    assert.equal(detail.grammarTopics.length, c.grammarIds.length);
  }
});

test('every grammar topic contains all 14 educational fields and interactive quizzes', () => {
  const topics = getGrammarTopicsFromDb();
  for (const g of topics) {
    assert.ok(g.title.en && g.title.ru && g.title.uk, `${g.id} missing title`);
    assert.ok(g.explanation.en && g.explanation.ru && g.explanation.uk, `${g.id} missing explanation`);
    assert.ok(g.formula.length > 0, `${g.id} missing formula`);
    assert.ok(g.affirmative.length > 0, `${g.id} missing affirmative`);
    assert.ok(g.negative.length > 0, `${g.id} missing negative`);
    assert.ok(g.question.length > 0, `${g.id} missing question`);
    assert.ok(g.examples.length >= 2, `${g.id} needs >=2 examples`);
    assert.ok(g.comparison.en.length > 0, `${g.id} missing comparison`);
    assert.ok(g.exceptions.en.length > 0, `${g.id} missing exceptions`);
    assert.ok(g.commonMistakes.length >= 1, `${g.id} needs >=1 common mistake`);
    assert.ok(g.exercises.length >= 1, `${g.id} needs >=1 interactive exercise`);
    assert.ok(g.quiz.length >= 1, `${g.id} needs >=1 quiz question`);
  }
});

test('authored flagship lesson resolves full pedagogy and vocab items from SQLite', () => {
  const lesson = getFullLessonFromDb('a0-m4-l1');
  assert.ok(lesson, 'a0-m4-l1 should exist');
  assert.equal(lesson.status, 'authored');
  assert.ok(lesson.pedagogy, 'authored lesson must have pedagogy pack');
  assert.ok(lesson.vocabItems.length > 0, 'authored lesson must resolve vocab items');

  const confusing = queryLexiconFromDb({ category: 'confusing_words', limit: 20 });
  assert.ok(confusing.total > 0 && confusing.items.length > 0);
});

import {
  appendAiConversationMessageInDb,
  clearAiConversationInDb,
  getAiConversationFromDb,
  getEcosystemDb,
  getLearningAnalyticsFromDb,
  getListeningMaterialsFromDb,
  getReadingMaterialsFromDb,
  getVideoSpecsFromDb,
  recordLearningEventInDb,
  recordUserErrorInDb,
  resolveUserErrorInDb,
} from './ecosystem-db.ts';

test('reading library has >=14 CEFR materials covering all 12 genres', () => {
  const items = getReadingMaterialsFromDb();
  assert.ok(items.length >= 14, `expected >=14 reading materials, got ${items.length}`);
  const genres = new Set(items.map((r) => r.genre));
  const expected = [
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
  ];
  for (const g of expected) {
    assert.ok(genres.has(g as typeof items[number]['genre']), `missing reading genre "${g}"`);
  }
  for (const r of items) {
    assert.ok(r.paragraphsEn.length >= 2 && r.paragraphsRu.length === r.paragraphsEn.length);
    assert.ok(r.paragraphsUk.length === r.paragraphsEn.length);
    assert.ok(r.glossary.length >= 2);
    assert.ok(r.questions.length >= 2);
  }
});

test('listening library has >=14 tracks covering all 12 formats and both UK/US accents', () => {
  const items = getListeningMaterialsFromDb();
  assert.ok(items.length >= 14, `expected >=14 listening tracks, got ${items.length}`);
  const formats = new Set(items.map((l) => l.format));
  const expected = [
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
  ];
  for (const f of expected) {
    assert.ok(formats.has(f as typeof items[number]['format']), `missing listening format "${f}"`);
  }
  const accents = new Set(items.map((l) => l.accent));
  assert.ok(accents.has('en-GB') && accents.has('en-US'));
  for (const l of items) {
    assert.ok(l.segments.length >= 2);
    assert.ok(l.questions.length >= 1);
    assert.ok(l.dictationSentence.trim().length > 5);
  }
});

test('video catalog contains >=10 honest video specs with zero fake stream URLs', () => {
  const items = getVideoSpecsFromDb();
  assert.ok(items.length >= 10, `expected >=10 video specs, got ${items.length}`);
  for (const v of items) {
    if (v.status === 'ready') {
      assert.ok(
        v.streamUrl && v.streamUrl.startsWith('/api/media/') && v.streamUrl.endsWith('/stream'),
        `ready video ${v.id} must stream from local /api/media/:id/stream, got ${v.streamUrl}`
      );
    } else if (v.status === 'linked_stream') {
      assert.ok(
        v.streamUrl && v.streamUrl.startsWith('https://www.youtube-nocookie.com/embed/'),
        `linked video ${v.id} must use safe youtube-nocookie embed URL`
      );
    } else {
      assert.equal(v.streamUrl, null, `pending video spec ${v.id} must not contain a fake streamUrl`);
    }
    assert.ok(v.keyLines.length >= 1);
    assert.ok(v.whileWatchCheck.options.length >= 2);
  }
});

test('error lab, analytics events, and AI conversation persistence work end-to-end', () => {
  const db = getEcosystemDb();
  const errRec = recordUserErrorInDb({
    sourceType: 'reading',
    sourceId: 'unit-test-read',
    cefr: 'B1',
    prompt: 'UNIT_TEST_PROMPT',
    userAnswer: 'Wrong option',
    correctAnswer: 'Right option',
    explanation: 'Test explanation',
  });
  assert.equal(errRec.resolved, false);
  const resolved = resolveUserErrorInDb(errRec.id);
  assert.equal(resolved?.resolved, true);

  const evt = recordLearningEventInDb({
    eventType: 'reading_completed',
    entityId: 'unit-test-read',
    cefr: 'B1',
    score: 90,
  });
  const analytics = getLearningAnalyticsFromDb();
  assert.ok(analytics.readingCompleted >= 1);
  assert.ok(analytics.contentTotals.readingMaterials >= 14);
  assert.ok(analytics.contentTotals.listeningMaterials >= 14);
  assert.ok(analytics.contentTotals.videoSpecs >= 10);

  appendAiConversationMessageInDb('free_conversation', { role: 'user', content: 'UNIT_TEST_MSG' });
  const conv = getAiConversationFromDb('free_conversation');
  assert.ok(conv.some((m) => m.content === 'UNIT_TEST_MSG'));

  // Clean up synthetic test records
  db.prepare('DELETE FROM user_errors WHERE id = ?').run(errRec.id);
  db.prepare('DELETE FROM learning_events WHERE id = ?').run(evt.id);
  clearAiConversationInDb('free_conversation');
});

