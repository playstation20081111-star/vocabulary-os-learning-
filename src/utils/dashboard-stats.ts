export function computeGoalPercent(completed: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  if (!Number.isFinite(completed) || completed <= 0) return 0;
  return Math.min(100, Math.round((completed / target) * 100));
}

export function formatAccuracy(percent: number | null): string {
  if (percent === null || !Number.isFinite(percent)) return '—';
  return `${Math.max(0, Math.min(100, Math.round(percent)))}%`;
}

export function clampDailyGoal(value: number): number {
  if (!Number.isFinite(value)) return 20;
  return Math.max(5, Math.min(200, Math.round(value)));
}
