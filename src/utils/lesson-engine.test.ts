import assert from 'node:assert/strict';
import test from 'node:test';
import { CURRICULUM_UNITS } from '../data/curriculum';
import { UNIT_PEDAGOGY } from '../data/lesson-content';
import { STARTER_VOCAB_ENTRIES } from '../data/starter-vocab';
import {
  buildAdaptiveReviewSteps,
  buildLessonSteps,
  computeMasteryUpdate,
  getCefrBandForCurriculum,
  pickSameLevelDistractors,
  requeueMissedStep,
} from './lesson-engine';

test('all 28 curriculum units have authored pedagogy packs and CEFR-pure vocab IDs', () => {
  assert.equal(CURRICULUM_UNITS.length, 28);
  const byId = new Map(STARTER_VOCAB_ENTRIES.map((e) => [e.id, e]));

  for (const unit of CURRICULUM_UNITS) {
    const pack = UNIT_PEDAGOGY[unit.id];
    assert.ok(pack, `Missing pedagogy pack for ${unit.id}`);
    assert.ok(pack.grammarChecks.length >= 1, `Unit ${unit.id} must have grammarChecks`);
    assert.ok(pack.clozeItems.length >= 1, `Unit ${unit.id} must have clozeItems`);
    assert.ok(pack.speakingTarget.length > 0, `Unit ${unit.id} must have speakingTarget`);
    assert.ok(pack.writingAnswer.length > 0, `Unit ${unit.id} must have writingAnswer`);

    const expectedBand = getCefrBandForCurriculum(unit.level);
    assert.ok(unit.vocabIds.length >= 4, `Unit ${unit.id} should have at least 4 vocabIds`);
    for (const vid of unit.vocabIds) {
      const entry = byId.get(vid);
      assert.ok(entry, `Vocab ID "${vid}" in unit "${unit.id}" does not exist in STARTER_VOCAB_ENTRIES`);
      assert.equal(
        entry.cefr,
        expectedBand,
        `CEFR leak in unit "${unit.id}" (${unit.level}): word "${entry.english}" (${entry.id}) is ${entry.cefr}, expected ${expectedBand}`
      );
    }

    if (unit.archetype === 'reading') {
      assert.ok(pack.reading, `Reading unit ${unit.id} must include a reading passage block`);
    }
  }
});

test('pickSameLevelDistractors never leaks lower-level words into C1 or C2', () => {
  const c1Target = STARTER_VOCAB_ENTRIES.find((e) => e.cefr === 'C1');
  const c2Target = STARTER_VOCAB_ENTRIES.find((e) => e.cefr === 'C2');
  assert.ok(c1Target && c2Target);

  const c1Distractors = pickSameLevelDistractors(c1Target, STARTER_VOCAB_ENTRIES, 'C1', 3, 7);
  assert.equal(c1Distractors.length, 3);
  for (const d of c1Distractors) {
    assert.equal(d.cefr, 'C1', `Expected C1 distractor, got ${d.english} (${d.cefr})`);
    assert.notEqual(d.id, c1Target.id);
  }

  const c2Distractors = pickSameLevelDistractors(c2Target, STARTER_VOCAB_ENTRIES, 'C2', 3, 11);
  assert.equal(c2Distractors.length, 3);
  for (const d of c2Distractors) {
    assert.equal(d.cefr, 'C2', `Expected C2 distractor, got ${d.english} (${d.cefr})`);
    assert.notEqual(d.id, c2Target.id);
  }
});

test('four unit archetypes produce genuinely distinct step sequences', () => {
  const byId = new Map(STARTER_VOCAB_ENTRIES.map((e) => [e.id, e]));
  const c1Units = CURRICULUM_UNITS.filter((u) => u.level === 'C1');
  assert.equal(c1Units.length, 4);

  const signatures = new Set<string>();
  for (const unit of c1Units) {
    const words = unit.vocabIds.map((id) => byId.get(id)!).filter(Boolean);
    const steps = buildLessonSteps(unit, words, STARTER_VOCAB_ENTRIES, UNIT_PEDAGOGY[unit.id]);
    assert.ok(steps.length >= 6, `Unit ${unit.id} should produce a rich multi-step flow`);

    for (const step of steps) {
      if (step.kind === 'listen_pick') {
        assert.equal(step.options.length, 4);
        for (const opt of step.options) {
          assert.equal(opt.cefr, 'C1', `Listening leak in ${unit.id}: ${opt.english} is ${opt.cefr}`);
        }
      }
    }

    const sig = steps.map((s) => s.kind).join('>');
    assert.ok(!signatures.has(sig), `Duplicate step sequence found for ${unit.id}: ${sig}`);
    signatures.add(sig);
  }
});

test('requeueMissedStep appends missed graded step once and never loops infinitely', () => {
  const byId = new Map(STARTER_VOCAB_ENTRIES.map((e) => [e.id, e]));
  const unit = CURRICULUM_UNITS[0];
  const words = unit.vocabIds.map((id) => byId.get(id)!).filter(Boolean);
  const steps = buildLessonSteps(unit, words, STARTER_VOCAB_ENTRIES, UNIT_PEDAGOGY[unit.id]);

  const conceptStep = steps[0];
  assert.equal(requeueMissedStep(steps, 0, conceptStep).length, steps.length);

  const quizIdx = steps.findIndex((s) => s.kind === 'grammar_choice');
  assert.ok(quizIdx >= 0);
  const quizStep = steps[quizIdx];

  const afterFirstMiss = requeueMissedStep(steps, quizIdx, quizStep);
  assert.equal(afterFirstMiss.length, steps.length + 1);
  assert.equal(afterFirstMiss[afterFirstMiss.length - 1].retry, true);

  const afterDuplicateCall = requeueMissedStep(afterFirstMiss, quizIdx, quizStep);
  assert.equal(afterDuplicateCall.length, afterFirstMiss.length);

  const retryStep = afterFirstMiss[afterFirstMiss.length - 1];
  const afterRetryMiss = requeueMissedStep(afterFirstMiss, afterFirstMiss.length - 1, retryStep);
  assert.equal(afterRetryMiss.length, afterFirstMiss.length);
});

test('computeMasteryUpdate tracks attempts, bestAccuracy, and 85% mastery threshold', () => {
  const first = computeMasteryUpdate(undefined, 7, 10, '2026-12-21T10:00:00.000Z');
  assert.equal(first.attempts, 1);
  assert.equal(first.bestAccuracy, 70);
  assert.equal(first.mastered, false);

  const second = computeMasteryUpdate(first, 9, 10, '2026-12-21T11:00:00.000Z');
  assert.equal(second.attempts, 2);
  assert.equal(second.bestAccuracy, 90);
  assert.equal(second.mastered, true);

  const third = computeMasteryUpdate(second, 5, 10, '2026-12-21T12:00:00.000Z');
  assert.equal(third.attempts, 3);
  assert.equal(third.bestAccuracy, 90);
  assert.equal(third.mastered, true);
});

test('buildAdaptiveReviewSteps locks distractors to each target word CEFR level', () => {
  const steps = buildAdaptiveReviewSteps(STARTER_VOCAB_ENTRIES, 'C2');
  assert.ok(steps.length >= 5);
  for (const step of steps) {
    if (step.kind === 'listen_pick') {
      for (const opt of step.options) {
        assert.equal(opt.cefr, step.target.cefr);
      }
    }
  }
});
