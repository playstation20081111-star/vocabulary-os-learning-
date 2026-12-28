import type {
  CefrLevel,
  CurriculumLevel,
  DailyActivityEntry,
  OnboardingProfile,
  StudyPlan,
} from '../contracts/models';

const LEVEL_RANK: Record<CurriculumLevel, number> = {
  A0: 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

export function compareLevels(a: CurriculumLevel, b: CurriculumLevel): number {
  return LEVEL_RANK[a] - LEVEL_RANK[b];
}

export function normalizeTargetLevel(
  current: CurriculumLevel,
  target: CefrLevel
): CefrLevel {
  if (LEVEL_RANK[target] <= LEVEL_RANK[current]) {
    if (current === 'C2') return 'C2';
    const nextOrder: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const idx = Math.min(nextOrder.length - 1, LEVEL_RANK[current]);
    return nextOrder[idx];
  }
  return target;
}

export function evaluatePlacementLevel(correctCount: number, totalCount: number): CurriculumLevel {
  if (totalCount <= 0) return 'A1';
  const ratio = correctCount / totalCount;
  if (ratio <= 0.15) return 'A0';
  if (ratio <= 0.35) return 'A1';
  if (ratio <= 0.55) return 'A2';
  if (ratio <= 0.72) return 'B1';
  if (ratio <= 0.88) return 'B2';
  return 'C1';
}

export function generateStudyPlan(
  profile: OnboardingProfile,
  availableUnitIds: { id: string; level: CurriculumLevel }[] = []
): StudyPlan {
  const safeTarget = normalizeTargetLevel(profile.currentLevel, profile.targetLevel);
  const levelGap = Math.max(1, LEVEL_RANK[safeTarget] - LEVEL_RANK[profile.currentLevel]);
  const dailyMinutes = Math.max(5, Math.min(90, Math.round(profile.dailyMinutes || 15)));

  const hasExams = profile.goals.includes('exams') || profile.focuses.includes('exams');
  const hasCareerIt = profile.goals.includes('career') || profile.goals.includes('it');
  const hasTravelDaily =
    profile.goals.includes('travel') ||
    profile.goals.includes('daily') ||
    profile.goals.includes('relocation');
  const hasAcademic = profile.goals.includes('study') || profile.goals.includes('media');

  const trackKey: StudyPlan['trackKey'] = hasExams
    ? 'exam_prep'
    : hasCareerIt
    ? 'career_it'
    : hasTravelDaily
    ? 'travel_daily'
    : hasAcademic
    ? 'academic'
    : 'balanced';

  const hoursPerLevel = profile.ageGroup === '14_17' || profile.ageGroup === '18_24' ? 42 : 48;
  const totalMinutesNeeded = levelGap * hoursPerLevel * 60;
  const estimatedWeeks = Math.max(
    4,
    Math.min(104, Math.ceil(totalMinutesNeeded / (dailyMinutes * 6)))
  );

  // Allocate daily study time cleanly so segments sum exactly to dailyMinutes
  let vocabRatio = 0.35;
  let grammarRatio = 0.25;
  let examRatio = hasExams ? 0.25 : 0;

  if (trackKey === 'travel_daily') {
    vocabRatio = 0.45;
    grammarRatio = 0.2;
  } else if (trackKey === 'career_it') {
    vocabRatio = 0.35;
    grammarRatio = 0.25;
  } else if (trackKey === 'exam_prep') {
    vocabRatio = 0.25;
    grammarRatio = 0.25;
  }

  const vocabMinutes = Math.max(2, Math.round(dailyMinutes * vocabRatio));
  const grammarMinutes = Math.max(1, Math.round(dailyMinutes * grammarRatio));
  const examMinutes = examRatio > 0 ? Math.max(2, Math.round(dailyMinutes * examRatio)) : 0;
  const practiceMinutes = Math.max(1, dailyMinutes - vocabMinutes - grammarMinutes - examMinutes);

  const dailyWordTarget = Math.max(8, Math.min(60, Math.round(dailyMinutes * 1.15)));

  const startRank = LEVEL_RANK[profile.currentLevel];
  const targetRank = LEVEL_RANK[safeTarget];
  const recommendedUnitIds = availableUnitIds
    .filter((u) => {
      const r = LEVEL_RANK[u.level];
      return r >= startRank && r <= targetRank;
    })
    .slice(0, 6)
    .map((u) => u.id);

  return {
    startLevel: profile.currentLevel,
    targetLevel: safeTarget,
    dailyMinutes,
    dailyWordTarget,
    estimatedWeeks,
    trackKey,
    breakdown: {
      vocabMinutes,
      grammarMinutes,
      practiceMinutes,
      examMinutes,
    },
    recommendedUnitIds,
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeStreakDays(
  dailyActivity: Record<string, DailyActivityEntry>,
  now: Date = new Date()
): number {
  let streak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Allow today to be unlogged yet if yesterday was active
  const todayKey = getLocalDateKey(cursor);
  const todayEntry = dailyActivity[todayKey];
  const hasTodayActivity = Boolean(todayEntry && (todayEntry.reviews > 0 || todayEntry.minutes > 0));
  if (!hasTodayActivity) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i += 1) {
    const key = getLocalDateKey(cursor);
    const entry = dailyActivity[key];
    if (entry && (entry.reviews > 0 || entry.minutes > 0)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
