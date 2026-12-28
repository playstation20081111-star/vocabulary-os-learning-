import assert from 'node:assert/strict';
import test from 'node:test';
import { parseVocabImportText } from './vocab-import';

test('parseVocabImportText handles dash, tab, CSV, and inline IPA lists', () => {
  const input = [
    'english,translationRu,translationUk,ipa,cefr',
    'resilient,устойчивый,стійкий,/rɪˈzɪliənt/,B2',
    'breakthrough /ˈbreɪkθruː/ — прорыв',
    'nuance\tнюанс\tнюанс',
    'resilient - duplicate should be skipped',
  ].join('\n');

  const parsed = parseVocabImportText(input);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].english, 'resilient');
  assert.equal(parsed[0].cefr, 'B2');
  assert.equal(parsed[1].ipa, '/ˈbreɪkθruː/');
  assert.equal(parsed[2].translationRu, 'нюанс');
});

test('parseVocabImportText handles Apple Notes vertical alternating 2-line and 3-line tables', () => {
  const notesVertical = [
    'Word',
    'Перевод',
    'resilient',
    '[rɪˈzɪliənt]',
    'устойчивый',
    'breakthrough',
    'прорыв',
    'ambiguous',
    'двусмысленный',
  ].join('\n');

  const parsed = parseVocabImportText(notesVertical);
  assert.equal(parsed.length, 3);
  assert.deepEqual(
    parsed.map((p) => ({ en: p.english, ru: p.translationRu, ipa: p.ipa })),
    [
      { en: 'resilient', ru: 'устойчивый', ipa: '[rɪˈzɪliənt]' },
      { en: 'breakthrough', ru: 'прорыв', ipa: '' },
      { en: 'ambiguous', ru: 'двусмысленный', ipa: '' },
    ]
  );
});

test('parseVocabImportText handles swapped Cyrillic-first columns and vertical pairs', () => {
  const swapped = [
    'Перевод — Английский',
    'устойчивый — resilient',
    'прорыв\tbreakthrough',
    'ясность',
    'clarity',
  ].join('\n');

  const parsed = parseVocabImportText(swapped);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].english, 'resilient');
  assert.equal(parsed[0].translationRu, 'устойчивый');
  assert.equal(parsed[1].english, 'breakthrough');
  assert.equal(parsed[1].translationRu, 'прорыв');
  assert.equal(parsed[2].english, 'clarity');
  assert.equal(parsed[2].translationRu, 'ясность');
});

test('parseVocabImportText handles Markdown pipe tables, multi-space columns, unspaced dashes, arrows, and quoted CSV commas', () => {
  const mixed = [
    '| № | English | Перевод | CEFR |',
    '| --- | --- | --- | --- |',
    '| 1 | well-known | известный, популярный | B1 |',
    '2. hustle -> суетиться',
    '3) deadline=крайний срок',
    '4. threshold     порог',
    '"overcome","преодолеть, пережить","подолати"',
    'apple-яблоко',
  ].join('\n');

  const parsed = parseVocabImportText(mixed);
  assert.equal(parsed.length, 6);
  assert.equal(parsed[0].english, 'well-known');
  assert.equal(parsed[0].translationRu, 'известный, популярный');
  assert.equal(parsed[0].cefr, 'B1');
  assert.equal(parsed[1].english, 'hustle');
  assert.equal(parsed[1].translationRu, 'суетиться');
  assert.equal(parsed[2].english, 'deadline');
  assert.equal(parsed[2].translationRu, 'крайний срок');
  assert.equal(parsed[3].english, 'threshold');
  assert.equal(parsed[3].translationRu, 'порог');
  assert.equal(parsed[4].english, 'overcome');
  assert.equal(parsed[4].translationRu, 'преодолеть, пережить');
  assert.equal(parsed[4].translationUk, 'подолати');
  assert.equal(parsed[5].english, 'apple');
  assert.equal(parsed[5].translationRu, 'яблоко');
});

test('parseVocabImportText extracts unique words from raw English prose and skips stopwords', () => {
  const prose =
    'Technology transforms education quickly and helps ambitious learners achieve remarkable fluency.';
  const parsed = parseVocabImportText(prose);
  const words = parsed.map((p) => p.english);
  assert.equal(words.includes('technology'), true);
  assert.equal(words.includes('fluency'), true);
  assert.equal(words.includes('and'), false);
});

test('parseVocabImportText parses JSON exports cleanly', () => {
  const json = JSON.stringify([
    { english: 'clarity', translationRu: 'ясность', translationUk: 'ясність', ipa: '/ˈklærəti/', cefr: 'B2' },
  ]);
  const parsed = parseVocabImportText(json);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].english, 'clarity');
  assert.equal(parsed[0].translationUk, 'ясність');
});
