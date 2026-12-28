import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { Request, Response } from 'express';
import type { FullLessonRecord } from '../../src/contracts/ecosystem.ts';
import {
  LocalDiskStorageAdapter,
  resolveSafeStoragePath,
  sha256Hex,
} from './storage-adapter.ts';
import {
  isSrtContent,
  normalizeTimestampToSec,
  parseVttCues,
  sanitizeFilename,
  srtToVtt,
} from '../utils/subtitles.ts';
import { buildTtsCacheKey } from './tts-service.ts';
import { evaluateLessonQuality } from './content-quality.ts';
import { listIntegrationStatuses } from './integration-manager.ts';
import { getAdminAuthStatus, loginAdmin, requireAdmin } from '../middleware/admin-auth.ts';
import { redactSecrets } from './reliability.ts';

function makeCompleteLesson(id: string, passage: string): FullLessonRecord {
  return {
    id,
    levelCode: 'A1',
    moduleId: 'mod-a1-1',
    lessonNumber: 1,
    globalOrder: 1,
    archetype: 'grammar',
    status: 'authored',
    title: { en: 'Present Simple', ru: 'Настоящее простое', uk: 'Теперішній простий' },
    objective: { en: 'Use daily routines', ru: 'Описывать рутину', uk: 'Описувати рутину' },
    summary: { en: 'Routine basics', ru: 'Основы рутины', uk: 'Основи рутини' },
    estimatedMinutes: 10,
    prevLessonId: null,
    nextLessonId: null,
    grammarTopicId: null,
    grammarTitle: { en: 'Present Simple', ru: 'Present Simple', uk: 'Present Simple' },
    grammarRule: {
      en: 'Add -s for he, she, and it in affirmative sentences.',
      ru: 'Добавляйте -s для he, she, it в утверждениях.',
      uk: 'Додавайте -s для he, she, it у стверджувальних реченнях.',
    },
    grammarExamples: ['She wakes up at seven.', 'They drink coffee.'],
    vocabIds: ['v1', 'v2', 'v3', 'v4'],
    vocabItems: [
      { id: 'v1', english: 'wake up', ipa: '/weɪk ʌp/', cefr: 'A1', kind: 'phrasal_verb', pos: 'verb', categories: ['everyday'], meanings: ['rise'], translationRu: 'просыпаться', translationUk: 'прокидатися', exampleEn: 'I wake up early.', exampleRu: 'Я просыпаюсь рано.', exampleUk: 'Я прокидаюся рано.', collocations: [], synonyms: [], antonyms: [], wordForms: [], usageNote: { en: '', ru: '', uk: '' }, commonMistake: null },
      { id: 'v2', english: 'commute', ipa: '/kəˈmjuːt/', cefr: 'A1', kind: 'word', pos: 'verb', categories: ['everyday'], meanings: ['travel'], translationRu: 'добираться', translationUk: 'добиратися', exampleEn: 'She commutes by train.', exampleRu: 'Она ездит на поезде.', exampleUk: 'Вона їздить потягом.', collocations: [], synonyms: [], antonyms: [], wordForms: [], usageNote: { en: '', ru: '', uk: '' }, commonMistake: null },
      { id: 'v3', english: 'schedule', ipa: '/ˈʃedjuːl/', cefr: 'A1', kind: 'word', pos: 'noun', categories: ['everyday'], meanings: ['timetable'], translationRu: 'расписание', translationUk: 'розклад', exampleEn: 'My schedule is full.', exampleRu: 'Мой график плотный.', exampleUk: 'Мій графік щільний.', collocations: [], synonyms: [], antonyms: [], wordForms: [], usageNote: { en: '', ru: '', uk: '' }, commonMistake: null },
      { id: 'v4', english: 'review', ipa: '/rɪˈvjuː/', cefr: 'A1', kind: 'word', pos: 'verb', categories: ['everyday'], meanings: ['revise'], translationRu: 'повторять', translationUk: 'повторювати', exampleEn: 'We review notes nightly.', exampleRu: 'Мы повторяем заметки вечером.', exampleUk: 'Ми повторюємо нотатки ввечері.', collocations: [], synonyms: [], antonyms: [], wordForms: [], usageNote: { en: '', ru: '', uk: '' }, commonMistake: null },
    ],
    pedagogy: {
      contrasts: [
        { wrong: 'She go to work.', right: 'She goes to work.', note: { en: '3rd person -s', ru: '3-е лицо -s', uk: '3-тя особа -s' } },
        { wrong: 'He do not drink tea.', right: 'He does not drink tea.', note: { en: 'Use does', ru: 'Используйте does', uk: 'Використовуйте does' } },
      ],
      grammarChecks: [
        { id: 'g1', prompt: { en: 'He ___ coffee.', ru: 'Он ___ кофе.', uk: 'Він ___ каву.' }, options: ['drink', 'drinks'], correctIndex: 1, explanation: { en: '3rd person singular', ru: '3-е лицо ед. ч.', uk: '3-тя особа одн.' } },
        { id: 'g2', prompt: { en: 'They ___ home early.', ru: 'Они ___ домой рано.', uk: 'Вони ___ додому рано.' }, options: ['arrive', 'arrives'], correctIndex: 0, explanation: { en: 'Plural verb base form', ru: 'Множественное число', uk: 'Множина' } },
      ],
      clozeItems: [
        { id: 'c1', before: 'Anna ', after: ' English every day.', answer: 'studies', options: ['study', 'studies'], translation: { en: 'studies', ru: 'изучает', uk: 'вивчає' }, explanation: { en: '3rd person -s', ru: '3-е лицо', uk: '3-тя особа' } },
        { id: 'c2', before: 'Do you ', after: ' near the park?', answer: 'live', options: ['live', 'lives'], translation: { en: 'live', ru: 'живёшь', uk: 'живеш' }, explanation: { en: 'base form after do', ru: 'базовая форма', uk: 'базова форма' } },
      ],
      errorFixes: [
        { id: 'e1', brokenSentence: 'My brother work in Kyiv.', options: ['My brother works in Kyiv.', 'My brother working in Kyiv.'], correctIndex: 0, explanation: { en: 'Add -s', ru: 'Добавьте -s', uk: 'Додайте -s' } },
      ],
      reading: {
        title: { en: 'A Busy Tuesday', ru: 'Насыщенный вторник', uk: 'Насичений вівторок' },
        passageEn: passage,
        question: { id: 'r1', prompt: { en: 'When does she leave?', ru: 'Когда она уходит?', uk: 'Коли вона йде?' }, options: ['At 8', 'At 11'], correctIndex: 0, explanation: { en: 'Stated in text', ru: 'Указано в тексте', uk: 'Вказано в тексті' } },
      },
      speakingTarget: 'I usually wake up at seven and review my English notes.',
      writingPrompt: { en: 'Write two sentences about your routine.', ru: 'Напишите два предложения о рутине.', uk: 'Напишіть два речення про рутину.' },
      writingAnswer: 'I wake up at seven. Then I drink coffee and study English.',
    },
  };
}

test('resolveSafeStoragePath confines keys and blocks traversal attacks', () => {
  const base = path.join(os.tmpdir(), 'aura-storage-confinement');
  const safe = resolveSafeStoragePath(base, 'tts/en-GB/sample.wav');
  assert.ok(safe.startsWith(path.resolve(base) + path.sep));
  assert.throws(() => resolveSafeStoragePath(base, '../secret.txt'));
  assert.throws(() => resolveSafeStoragePath(base, '../../etc/passwd'));
  assert.throws(() => resolveSafeStoragePath(base, '/etc/passwd'));
  assert.throws(() => resolveSafeStoragePath(base, 'tts/../../outside.mp4'));
});

test('LocalDiskStorageAdapter writes, verifies, hashes, checks health, and deletes objects', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-disk-test-'));
  try {
    const adapter = new LocalDiskStorageAdapter(tmpDir);
    const payload = Buffer.from('AURA_TEST_MEDIA_PAYLOAD');
    const key = 'videos/test-clip.bin';

    const meta = await adapter.putObject(key, payload, 'application/octet-stream');
    assert.equal(meta.provider, 'local_disk');
    assert.equal(meta.sizeBytes, payload.length);
    assert.equal(meta.sha256, sha256Hex(payload));
    assert.equal(await adapter.exists(key), true);
    assert.equal(await adapter.exists('videos/missing.bin'), false);

    const health = await adapter.healthCheck();
    assert.equal(health.ok, true);
    assert.equal(health.configured, true);

    assert.equal(await adapter.deleteObject(key), true);
    assert.equal(await adapter.exists(key), false);
    assert.equal(await adapter.deleteObject(key), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('subtitle helpers sanitize filenames, convert SRT to VTT, and parse cues', () => {
  const sanitized = sanitizeFilename('../../my clip?.mp4');
  assert.ok(!sanitized.includes('/'));
  assert.ok(!sanitized.includes('\\'));
  assert.ok(!sanitized.includes('?'));
  assert.ok(!sanitized.startsWith('.'));
  assert.ok(sanitized.endsWith('.mp4'));
  assert.ok(!sanitizeFilename('..\\..\\evil.mp4').includes('\\'));

  const srt = [
    '1',
    '00:00:01,250 --> 00:00:03,500',
    'Hello <b>everyone</b>!',
    '',
    '2',
    '00:00:04,000 --> 00:00:06,750',
    'Welcome to Aura English.',
  ].join('\n');

  assert.equal(isSrtContent(srt), true);
  const vtt = srtToVtt(srt);
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.equal(isSrtContent(vtt), false);
  assert.ok(vtt.includes('00:00:01.250 --> 00:00:03.500'));

  const cues = parseVttCues(srt);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].text, 'Hello everyone!');
  assert.equal(normalizeTimestampToSec('01:02:03,500'), 3723.5);
  assert.equal(cues[1].startSec, 4);
  assert.equal(cues[1].endSec, 6.75);
});

test('buildTtsCacheKey is deterministic and sensitive to synthesis parameters', () => {
  const base = buildTtsCacheKey({
    provider: 'gemini_tts',
    accent: 'en-GB',
    voiceId: 'Kore',
    speed: 1,
    text: 'Good morning',
  });
  const same = buildTtsCacheKey({
    provider: 'gemini_tts',
    accent: 'en-GB',
    voiceId: 'Kore',
    speed: 1.0,
    text: '  Good morning  ',
  });
  const diffAccent = buildTtsCacheKey({
    provider: 'gemini_tts',
    accent: 'en-US',
    voiceId: 'Kore',
    speed: 1,
    text: 'Good morning',
  });
  const diffSpeed = buildTtsCacheKey({
    provider: 'gemini_tts',
    accent: 'en-GB',
    voiceId: 'Kore',
    speed: 0.85,
    text: 'Good morning',
  });

  assert.equal(base, same);
  assert.notEqual(base, diffAccent);
  assert.notEqual(base, diffSpeed);
  assert.match(base, /^[a-f0-9]{64}$/);
});

test('evaluateLessonQuality scores drafts, complete lessons, and detects duplicate passages', () => {
  const passage =
    'Every Tuesday Lena wakes up at 8, checks her schedule on the train, and reviews five English verbs before work starts.';
  const seen = new Map<string, string>();

  const draft = makeCompleteLesson('les-draft', passage);
  draft.pedagogy = null;
  const draftReport = evaluateLessonQuality(draft, seen);
  assert.equal(draftReport.qualityStatus, 'draft');
  assert.equal(draftReport.score, 0);

  const good = makeCompleteLesson('les-1', passage);
  const goodReport = evaluateLessonQuality(good, seen);
  assert.equal(goodReport.qualityStatus, 'published');
  assert.equal(goodReport.score, 100);
  assert.equal(goodReport.duplicateSignals.length, 0);

  const dup = makeCompleteLesson('les-2', passage);
  const dupReport = evaluateLessonQuality(dup, seen);
  assert.ok(dupReport.duplicateSignals.length >= 1);
  assert.ok(dupReport.score < goodReport.score);
});

test('listIntegrationStatuses returns all 7 honest slots without leaking secret values', () => {
  const statuses = listIntegrationStatuses();
  assert.equal(statuses.length, 7);
  const ids = statuses.map((s) => s.id);
  for (const expected of [
    'ai_provider',
    'tts_provider',
    'video_generator',
    'video_hosting',
    'cloud_storage',
    'audio_storage',
    'media_processor',
  ]) {
    assert.ok(ids.includes(expected as typeof ids[number]), `Missing integration slot: ${expected}`);
  }
  const secretKey = process.env.GEMINI_API_KEY?.trim();
  if (secretKey && secretKey.length > 8) {
    assert.ok(!JSON.stringify(statuses).includes(secretKey), 'Secret leaked in integration statuses!');
  }
  assert.ok(!redactSecrets('key=AIzaSy1234567890abcdefghijklmnop').includes('AIzaSy1234567890abcdefghijklmnop'));
});

test('admin-auth enforces timing-safe env token check and rejects unauthenticated requests', () => {
  const prev = process.env.ADMIN_API_TOKEN;
  process.env.ADMIN_API_TOKEN = 'test-admin-secret-token-987654';
  try {
    const status = getAdminAuthStatus();
    assert.equal(status.envTokenConfigured, true);
    assert.equal(status.authMode, 'env_token');

    assert.equal(loginAdmin('wrong-token').ok, false);
    const okLogin = loginAdmin('test-admin-secret-token-987654');
    assert.equal(okLogin.ok, true);
    assert.ok(okLogin.token);

    const makeRes = () => {
      let statusCode = 200;
      let body: unknown = null;
      const res = {
        status(code: number) {
          statusCode = code;
          return res;
        },
        json(payload: unknown) {
          body = payload;
          return res;
        },
      } as unknown as Response;
      return { res, getStatus: () => statusCode, getBody: () => body };
    };

    // No header -> 401
    let nextCalled = false;
    const unauthRes = makeRes();
    requireAdmin({ headers: {} } as Request, unauthRes.res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(unauthRes.getStatus(), 401);

    // Wrong header -> 403
    const badRes = makeRes();
    requireAdmin(
      { headers: { authorization: 'Bearer wrong-token' } } as unknown as Request,
      badRes.res,
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, false);
    assert.equal(badRes.getStatus(), 403);

    // Valid session bearer -> allowed
    const okRes = makeRes();
    requireAdmin(
      { headers: { authorization: `Bearer ${okLogin.token}` } } as unknown as Request,
      okRes.res,
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, true);
  } finally {
    if (prev === undefined) delete process.env.ADMIN_API_TOKEN;
    else process.env.ADMIN_API_TOKEN = prev;
  }
});

test('free video builder wraps text, formats WebVTT timestamps, and validates YouTube URLs safely', async () => {
  const { extractYouTubeVideoId, formatVttTime, generateVttFromCues, wrapSlideText } = await import(
    './free-video-builder'
  );

  const wrapped = wrapSlideText('Hello everyone, welcome to your daily British English speaking practice!', 26, 4);
  assert.ok(wrapped.includes('\n'));
  for (const line of wrapped.split('\n')) {
    assert.ok(line.length <= 27, `Wrapped line too long: "${line}"`);
  }

  assert.equal(formatVttTime(0), '00:00:00.000');
  assert.equal(formatVttTime(65.4), '00:01:05.400');
  const vtt = generateVttFromCues([
    { startSec: 0.1, endSec: 2.5, text: 'First sentence.' },
    { startSec: 2.6, endSec: 5.0, text: 'Second sentence.' },
  ]);
  assert.ok(vtt.startsWith('WEBVTT\n\n'));
  assert.ok(vtt.includes('00:00:00.100 --> 00:00:02.500'));
  assert.ok(vtt.includes('Second sentence.'));

  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=12'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://evil.example.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(extractYouTubeVideoId('https://youtube.com/watch?v=short'), null);
});
