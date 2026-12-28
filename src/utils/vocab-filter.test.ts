import test from 'node:test';
import assert from 'node:assert/strict';
import type { VocabEntry } from '../contracts/models';
import {
  countDueEntries,
  countMasteredEntries,
  filterVocabEntries,
  validateVocabDraft,
} from './vocab-filter';

const SAMPLE: VocabEntry[] = [
  {
    id: '1',
    english: 'schedule',
    translationRu: 'расписание',
    translationUk: 'розклад',
    ipa: '/ˈʃedjuːl/',
    kind: 'word',
    pos: 'noun',
    cefr: 'A2',
    status: 'review',
    exampleEn: 'Check the train schedule.',
    exampleRu: 'Проверь расписание.',
    exampleUk: 'Перевір розклад.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '2',
    english: 'figure out',
    translationRu: 'разобраться',
    translationUk: 'розібратися',
    ipa: '/ˈfɪɡər aʊt/',
    kind: 'phrasal_verb',
    pos: 'verb',
    cefr: 'B1',
    status: 'mastered',
    exampleEn: 'We will figure out the answer.',
    exampleRu: 'Мы разберёмся.',
    exampleUk: 'Ми розберемося.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '3',
    english: 'luggage',
    translationRu: 'багаж',
    translationUk: 'багаж',
    ipa: '/ˈlʌɡɪdʒ/',
    kind: 'word',
    pos: 'noun',
    cefr: 'A2',
    status: 'learning',
    exampleEn: 'My luggage is light.',
    exampleRu: 'Мой багаж лёгкий.',
    exampleUk: 'Мій багаж легкий.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

test('filterVocabEntries filters by search query across English, RU, UK, and IPA', () => {
  assert.equal(
    filterVocabEntries(SAMPLE, { search: 'розклад', status: 'all', cefr: 'all', kind: 'all' })
      .length,
    1
  );
  assert.equal(
    filterVocabEntries(SAMPLE, { search: 'багаж', status: 'all', cefr: 'all', kind: 'all' }).length,
    1
  );
  assert.equal(
    filterVocabEntries(SAMPLE, { search: 'fɪɡər', status: 'all', cefr: 'all', kind: 'all' }).length,
    1
  );
});

test('filterVocabEntries filters by status, CEFR level, and kind', () => {
  assert.deepEqual(
    filterVocabEntries(SAMPLE, {
      search: '',
      status: 'all',
      cefr: 'A2',
      kind: 'word',
    }).map((e) => e.id),
    ['1', '3']
  );
  assert.deepEqual(
    filterVocabEntries(SAMPLE, {
      search: '',
      status: 'mastered',
      cefr: 'all',
      kind: 'phrasal_verb',
    }).map((e) => e.id),
    ['2']
  );
});

test('countDueEntries and countMasteredEntries return exact counts', () => {
  assert.equal(countDueEntries(SAMPLE), 2);
  assert.equal(countMasteredEntries(SAMPLE), 1);
});

test('validateVocabDraft enforces English and at least one translation', () => {
  assert.equal(
    validateVocabDraft({ english: '', translationRu: 'привет', translationUk: '' }),
    'english_required'
  );
  assert.equal(
    validateVocabDraft({ english: 'hello', translationRu: '  ', translationUk: '' }),
    'translation_required'
  );
  assert.equal(
    validateVocabDraft({ english: 'hello', translationRu: '', translationUk: 'привіт' }),
    null
  );
});
