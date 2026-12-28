import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BudgetLimitExceededError,
  estimateGeminiTextCostUsd,
  evaluateBudgetStatus,
  getBudgetConfig,
} from './budget-guard.ts';

test('getBudgetConfig applies conservative defaults and hard $85 ceiling', () => {
  const defaults = getBudgetConfig({});
  assert.equal(defaults.totalCapUsd, 20);
  assert.equal(defaults.dailyCapUsd, 1.5);
  assert.equal(defaults.dailyCallCap, 250);

  const clampedHigh = getBudgetConfig({
    AI_BUDGET_CAP_USD: '500',
    AI_DAILY_CAP_USD: '99',
    AI_DAILY_CALL_CAP: '99999',
  });
  assert.equal(clampedHigh.totalCapUsd, 85);
  assert.equal(clampedHigh.dailyCapUsd, 10);
  assert.equal(clampedHigh.dailyCallCap, 1500);

  const zeroPause = getBudgetConfig({
    AI_BUDGET_CAP_USD: '0',
    AI_DAILY_CAP_USD: '0',
    AI_DAILY_CALL_CAP: '0',
  });
  assert.equal(zeroPause.totalCapUsd, 0);
  assert.equal(zeroPause.dailyCapUsd, 0);
  assert.equal(zeroPause.dailyCallCap, 0);
});

test('evaluateBudgetStatus pauses deterministically on total cap, daily cap, or daily calls', () => {
  const config = { totalCapUsd: 20, dailyCapUsd: 1.5, dailyCallCap: 250 };

  const ok = evaluateBudgetStatus({ totalSpentUsd: 3.25, dailySpentUsd: 0.4, dailyCalls: 18 }, config);
  assert.equal(ok.paused, false);
  assert.equal(ok.pauseReason, null);
  assert.equal(ok.remainingTotalUsd, 16.75);
  assert.equal(ok.remainingDailyUsd, 1.1);

  const hitDailyCost = evaluateBudgetStatus({ totalSpentUsd: 3.25, dailySpentUsd: 1.5, dailyCalls: 18 }, config);
  assert.equal(hitDailyCost.paused, true);
  assert.equal(hitDailyCost.pauseReason, 'daily_cap');

  const hitDailyCalls = evaluateBudgetStatus({ totalSpentUsd: 3.25, dailySpentUsd: 0.5, dailyCalls: 250 }, config);
  assert.equal(hitDailyCalls.paused, true);
  assert.equal(hitDailyCalls.pauseReason, 'daily_calls');

  const hitTotal = evaluateBudgetStatus({ totalSpentUsd: 20.01, dailySpentUsd: 0.1, dailyCalls: 1 }, config);
  assert.equal(hitTotal.paused, true);
  assert.equal(hitTotal.pauseReason, 'total_cap');
});

test('estimateGeminiTextCostUsd enforces minimum conservative floor', () => {
  assert.equal(estimateGeminiTextCostUsd(100, 100), 0.001);
  assert.equal(estimateGeminiTextCostUsd(100, 100, 0.004), 0.004);
  const largeCost = estimateGeminiTextCostUsd(40_000, 20_000);
  assert.ok(largeCost > 0.005);
  const err = new BudgetLimitExceededError('total_cap');
  assert.equal(err.statusCode, 429);
});
