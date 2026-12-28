import { ensureMediaSchema, logSystemEvent } from '../db/media-db.ts';

export class BudgetLimitExceededError extends Error {
  readonly statusCode = 429;
  readonly reason: 'total_cap' | 'daily_cap' | 'daily_calls';

  constructor(
    reason: 'total_cap' | 'daily_cap' | 'daily_calls',
    message = 'AI budget safety cap reached so your Google Cloud credit cannot be exceeded. Cached lessons, offline vocabulary, exams, and device audio remain free.'
  ) {
    super(message);
    this.name = 'BudgetLimitExceededError';
    this.reason = reason;
  }
}

export interface BudgetConfig {
  totalCapUsd: number;
  dailyCapUsd: number;
  dailyCallCap: number;
}

export interface BudgetUsageSnapshot {
  totalSpentUsd: number;
  dailySpentUsd: number;
  dailyCalls: number;
}

export interface BudgetStatus extends BudgetConfig, BudgetUsageSnapshot {
  remainingTotalUsd: number;
  remainingDailyUsd: number;
  paused: boolean;
  pauseReason: 'total_cap' | 'daily_cap' | 'daily_calls' | null;
}

function parseCappedNumber(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

/**
 * Conservative defaults engineered around Google's $100 promotional credit:
 * - Total AI hard stop defaults to $20 (leaving an $80 safety reserve for Cloud Run / Firestore / overhead)
 * - Even if raised via env var, hard ceiling is $85 so it never reaches $100
 * - Daily spend stop defaults to $1.50 / day and max 250 uncached AI calls / day
 */
export function getBudgetConfig(env: Record<string, string | undefined> = process.env): BudgetConfig {
  return {
    totalCapUsd: Number(parseCappedNumber(env.AI_BUDGET_CAP_USD, 20, 0, 85).toFixed(2)),
    dailyCapUsd: Number(parseCappedNumber(env.AI_DAILY_CAP_USD, 1.5, 0, 10).toFixed(2)),
    dailyCallCap: Math.round(parseCappedNumber(env.AI_DAILY_CALL_CAP, 250, 0, 1500)),
  };
}

export function evaluateBudgetStatus(
  snapshot: BudgetUsageSnapshot,
  config: BudgetConfig
): BudgetStatus {
  const totalSpentUsd = Number(Math.max(0, snapshot.totalSpentUsd).toFixed(5));
  const dailySpentUsd = Number(Math.max(0, snapshot.dailySpentUsd).toFixed(5));
  const dailyCalls = Math.max(0, Math.round(snapshot.dailyCalls));

  let pauseReason: BudgetStatus['pauseReason'] = null;
  if (totalSpentUsd >= config.totalCapUsd) {
    pauseReason = 'total_cap';
  } else if (dailySpentUsd >= config.dailyCapUsd) {
    pauseReason = 'daily_cap';
  } else if (dailyCalls >= config.dailyCallCap) {
    pauseReason = 'daily_calls';
  }

  return {
    ...config,
    totalSpentUsd,
    dailySpentUsd,
    dailyCalls,
    remainingTotalUsd: Number(Math.max(0, config.totalCapUsd - totalSpentUsd).toFixed(4)),
    remainingDailyUsd: Number(Math.max(0, config.dailyCapUsd - dailySpentUsd).toFixed(4)),
    paused: pauseReason !== null,
    pauseReason,
  };
}

export function getBudgetStatus(): BudgetStatus {
  const db = ensureMediaSchema();
  const config = getBudgetConfig();
  const utcDayPrefix = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;

  const totalRow = db
    .prepare(
      `SELECT COALESCE(SUM(estimated_cost_usd), 0) AS spent
       FROM api_usage_logs
       WHERE status = 'ok'`
    )
    .get() as { spent: number } | undefined;

  const dailyRow = db
    .prepare(
      `SELECT COALESCE(SUM(estimated_cost_usd), 0) AS spent,
              COUNT(*) AS calls
       FROM api_usage_logs
       WHERE status = 'ok'
         AND estimated_cost_usd > 0
         AND created_at >= ?`
    )
    .get(utcDayPrefix) as { spent: number; calls: number } | undefined;

  return evaluateBudgetStatus(
    {
      totalSpentUsd: Number(totalRow?.spent ?? 0),
      dailySpentUsd: Number(dailyRow?.spent ?? 0),
      dailyCalls: Number(dailyRow?.calls ?? 0),
    },
    config
  );
}

let lastPauseLogAt = 0;

export function assertWithinAiBudget(operationLabel: string): BudgetStatus {
  const status = getBudgetStatus();
  if (!status.paused || !status.pauseReason) {
    return status;
  }

  const now = Date.now();
  if (now - lastPauseLogAt > 60_000) {
    lastPauseLogAt = now;
    logSystemEvent('warn', 'budget_guard', `Blocked ${operationLabel} due to ${status.pauseReason}`, {
      totalSpentUsd: status.totalSpentUsd,
      totalCapUsd: status.totalCapUsd,
      dailySpentUsd: status.dailySpentUsd,
      dailyCapUsd: status.dailyCapUsd,
      dailyCalls: status.dailyCalls,
      dailyCallCap: status.dailyCallCap,
    });
  }

  throw new BudgetLimitExceededError(status.pauseReason);
}

/**
 * Conservative upper-bound estimate for Gemini Flash/Helium text & JSON responses
 * so our internal ledger never undercounts real Google billing.
 */
export function estimateGeminiTextCostUsd(
  inputChars: number,
  outputChars: number,
  minFloorUsd = 0.001
): number {
  const estInputTokens = Math.max(1, Math.ceil(Math.max(0, inputChars) / 4));
  const estOutputTokens = Math.max(1, Math.ceil(Math.max(0, outputChars) / 4));
  const rawUsd = (estInputTokens / 1_000_000) * 0.3 + (estOutputTokens / 1_000_000) * 1.2;
  return Number(Math.max(minFloorUsd, rawUsd).toFixed(6));
}
