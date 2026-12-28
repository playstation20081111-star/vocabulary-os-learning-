import type { CefrLevel, ExamCategory } from '../contracts/models';

export function computePercent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((correct / total) * 100)));
}

/**
 * Estimates official Ukrainian NMT/ZNO 100–200 scaled score.
 * Official NMT threshold: 5/32 raw points ≈ 16% -> 100 scaled score, 32/32 -> 200.
 */
export function convertNmtTo200(correct: number, total: number): number | null {
  if (total <= 0) return null;
  const ratio = Math.max(0, Math.min(1, correct / total));
  const passThreshold = 5 / 32; // ~0.15625
  if (ratio < passThreshold) return null;
  const normalized = (ratio - passThreshold) / (1 - passThreshold);
  return Math.round(100 + normalized * 100);
}

export function estimateIeltsBand(correct: number, total: number): string {
  const pct = computePercent(correct, total);
  if (pct >= 93) return '8.5–9.0';
  if (pct >= 85) return '7.5–8.0';
  if (pct >= 73) return '6.5–7.0';
  if (pct >= 60) return '5.5–6.0';
  if (pct >= 45) return '4.5–5.0';
  return '≤ 4.0';
}

export function estimateExamCefr(correct: number, total: number): CefrLevel {
  const pct = computePercent(correct, total);
  if (pct >= 92) return 'C2';
  if (pct >= 82) return 'C1';
  if (pct >= 68) return 'B2';
  if (pct >= 52) return 'B1';
  if (pct >= 35) return 'A2';
  return 'A1';
}

export function formatScaledExamScore(
  category: ExamCategory,
  examId: string,
  correct: number,
  total: number
): string {
  if (category === 'nmt' || category === 'zno') {
    const score200 = convertNmtTo200(correct, total);
    return score200 !== null ? `${score200} / 200` : `< 100 (${computePercent(correct, total)}%)`;
  }
  if (examId.includes('ielts')) {
    return `Band ${estimateIeltsBand(correct, total)}`;
  }
  return `${estimateExamCefr(correct, total)} · ${computePercent(correct, total)}%`;
}

export function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
