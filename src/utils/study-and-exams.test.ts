import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeStreakDays,
  evaluatePlacementLevel,
  generateStudyPlan,
} from './study-plan';
import {
  computePercent,
  convertNmtTo200,
  estimateIeltsBand,
  formatCountdown,
  formatScaledExamScore,
} from './exam-scoring';

test('evaluatePlacementLevel maps scores cleanly across CEFR levels', () => {
  assert.equal(evaluatePlacementLevel(0, 5), 'A0');
  assert.equal(evaluatePlacementLevel(1, 5), 'A1');
  assert.equal(evaluatePlacementLevel(2, 5), 'A2');
  assert.equal(evaluatePlacementLevel(3, 5), 'B1');
  assert.equal(evaluatePlacementLevel(4, 5), 'B2');
  assert.equal(evaluatePlacementLevel(5, 5), 'C1');
});

test('generateStudyPlan computes exact daily breakdown and recommends matching units', () => {
  const plan = generateStudyPlan(
    {
      currentLevel: 'A2',
      targetLevel: 'B2',
      goals: ['exams'],
      focuses: ['exams', 'vocabulary'],
      ageGroup: '14_17',
      gender: 'prefer_not_say',
      dailyMinutes: 20,
      completedAt: '2026-12-20T00:00:00.000Z',
    },
    [
      { id: 'u-a1', level: 'A1' },
      { id: 'u-a2', level: 'A2' },
      { id: 'u-b1', level: 'B1' },
      { id: 'u-b2', level: 'B2' },
      { id: 'u-c1', level: 'C1' },
    ]
  );

  assert.equal(plan.trackKey, 'exam_prep');
  assert.equal(plan.dailyMinutes, 20);
  const sum =
    plan.breakdown.vocabMinutes +
    plan.breakdown.grammarMinutes +
    plan.breakdown.practiceMinutes +
    plan.breakdown.examMinutes;
  assert.equal(sum, 20);
  assert.deepEqual(plan.recommendedUnitIds, ['u-a2', 'u-b1', 'u-b2']);
});

test('computeStreakDays handles consecutive days and allows unlogged today', () => {
  const now = new Date('2026-12-20T12:00:00');
  const streak = computeStreakDays(
    {
      '2026-12-19': { reviews: 10, minutes: 8, correct: 9, total: 10 },
      '2026-12-18': { reviews: 5, minutes: 4, correct: 5, total: 5 },
      '2026-12-16': { reviews: 5, minutes: 4, correct: 4, total: 5 },
    },
    now
  );
  assert.equal(streak, 2);
});

test('exam scoring converts NMT 100-200 scale accurately and formats countdown', () => {
  assert.equal(convertNmtTo200(0, 32), null);
  assert.equal(convertNmtTo200(4, 32), null);
  assert.equal(convertNmtTo200(5, 32), 100);
  assert.equal(convertNmtTo200(32, 32), 200);
  assert.equal(computePercent(6, 8), 75);
  assert.equal(estimateIeltsBand(9, 10), '7.5–8.0');
  assert.equal(formatScaledExamScore('nmt', 'nmt-2025', 8, 8), '200 / 200');
  assert.equal(formatCountdown(125), '02:05');
});
