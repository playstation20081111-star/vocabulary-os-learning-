import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_MODULE_BLUEPRINTS } from './ecosystem/syllabus-matrix.ts';
import { EXAM_VARIANTS } from './exams.ts';
import { STARTER_VOCAB_ENTRIES } from './starter-vocab.ts';
import { VOCAB_PACK_A1_A2 } from './vocab-packs/a1-a2.ts';
import { VOCAB_PACK_B1_B2 } from './vocab-packs/b1-b2.ts';
import { VOCAB_PACK_C1_C2 } from './vocab-packs/c1-c2.ts';
import { VOCAB_PACK_CORE_FREQUENCY } from './vocab-packs/core-frequency.ts';

test('no vocabulary pack contains placeholder "Try using" or "Попробуй использовать" examples', () => {
  const allEntries = [
    ...STARTER_VOCAB_ENTRIES,
    ...VOCAB_PACK_A1_A2,
    ...VOCAB_PACK_B1_B2,
    ...VOCAB_PACK_C1_C2,
    ...VOCAB_PACK_CORE_FREQUENCY,
  ];
  assert.ok(allEntries.length > 200);

  for (const entry of allEntries) {
    assert.ok(entry.exampleEn.trim().length > 0, `Missing exampleEn for ${entry.english}`);
    assert.ok(
      !/try using\b/i.test(entry.exampleEn),
      `Placeholder exampleEn found for "${entry.english}": ${entry.exampleEn}`
    );
    assert.ok(
      !/попробуй использовать/i.test(entry.exampleRu ?? ''),
      `Placeholder exampleRu found for "${entry.english}": ${entry.exampleRu}`
    );
  }
});

test('fresh guest starter vocabulary defaults to status "new" for clean zero baseline', () => {
  for (const entry of STARTER_VOCAB_ENTRIES) {
    assert.equal(entry.status, 'new', `Expected starter entry ${entry.english} to start as "new"`);
  }
});

test('syllabus M4 greetings grammarFocus is aligned with greetings & introductions', () => {
  const greetingsMod = ALL_MODULE_BLUEPRINTS.find(
    (m) => m.levelCode === 'A0' && m.moduleNumber === 4
  );
  assert.ok(greetingsMod);
  assert.ok(
    /greeting/i.test(greetingsMod.grammarFocus),
    `Expected A0 M4 grammarFocus to reference greetings, got: ${greetingsMod.grammarFocus}`
  );
});

test('NMT 2023 exam variant matches NMT 2024/2025 CEFR level B2', () => {
  const nmt2023 = EXAM_VARIANTS.find((e) => e.id === 'nmt-2023');
  assert.ok(nmt2023);
  assert.equal(nmt2023.level, 'B2');
});
