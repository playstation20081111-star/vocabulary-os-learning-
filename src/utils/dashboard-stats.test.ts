import test from 'node:test';
import assert from 'node:assert/strict';
import { clampDailyGoal, computeGoalPercent, formatAccuracy } from './dashboard-stats';

test('computeGoalPercent handles zero, partial, full, and overflowing values', () => {
  assert.equal(computeGoalPercent(0, 20), 0);
  assert.equal(computeGoalPercent(10, 20), 50);
  assert.equal(computeGoalPercent(20, 20), 100);
  assert.equal(computeGoalPercent(35, 20), 100);
  assert.equal(computeGoalPercent(5, 0), 0);
});

test('formatAccuracy returns em dash when no sessions exist yet', () => {
  assert.equal(formatAccuracy(null), '—');
  assert.equal(formatAccuracy(87.4), '87%');
  assert.equal(formatAccuracy(120), '100%');
});

test('clampDailyGoal keeps targets within safe bounds', () => {
  assert.equal(clampDailyGoal(2), 5);
  assert.equal(clampDailyGoal(25), 25);
  assert.equal(clampDailyGoal(500), 200);
  assert.equal(clampDailyGoal(NaN), 20);
});
