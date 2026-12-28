import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DailyActivityEntry,
  ExamAttemptRecord,
  OnboardingProfile,
  StudyPlan,
  UnitMasteryRecord,
  UserProfileState,
} from '../contracts/models';
import { computeMasteryUpdate } from '../utils/lesson-engine';
import { computeStreakDays, getLocalDateKey } from '../utils/study-plan';
import { emitIslandPulse } from './dynamic-island-bus';
import { loadCloudProgress, saveCloudProgress } from './firebase';

const STORAGE_PREFIX = 'aura_english_progress_v1';

interface PersistedProgressData {
  profile: UserProfileState;
  completedUnitIds: string[];
  completedStoryIds: string[];
  unitMastery: Record<string, UnitMasteryRecord>;
  xp: number;
  dailyActivity: Record<string, DailyActivityEntry>;
  examAttempts: ExamAttemptRecord[];
}

const DEFAULT_PROGRESS: PersistedProgressData = {
  profile: {
    avatarDataUrl: null,
    bio: '',
    onboarding: null,
    studyPlan: null,
    onboardingDismissed: false,
  },
  completedUnitIds: [],
  completedStoryIds: [],
  unitMastery: {},
  xp: 0,
  dailyActivity: {},
  examAttempts: [],
};

function mergeDailyActivity(
  local: Record<string, DailyActivityEntry>,
  cloud: Record<string, DailyActivityEntry>
): Record<string, DailyActivityEntry> {
  const merged: Record<string, DailyActivityEntry> = { ...local };
  for (const [k, cVal] of Object.entries(cloud)) {
    const lVal = merged[k];
    if (!lVal || cVal.reviews >= lVal.reviews) {
      merged[k] = cVal;
    }
  }
  return merged;
}

function mergeProgressData(
  local: PersistedProgressData,
  cloud: PersistedProgressData
): PersistedProgressData {
  const unitSet = new Set([...cloud.completedUnitIds, ...local.completedUnitIds]);
  const storySet = new Set([...cloud.completedStoryIds, ...local.completedStoryIds]);
  const examById = new Map<string, ExamAttemptRecord>();
  [...cloud.examAttempts, ...local.examAttempts].forEach((a) => examById.set(a.id, a));
  const mergedExams = Array.from(examById.values())
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 50);

  return {
    profile: {
      avatarDataUrl: cloud.profile.avatarDataUrl ?? local.profile.avatarDataUrl,
      bio: cloud.profile.bio || local.profile.bio,
      onboarding: cloud.profile.onboarding ?? local.profile.onboarding,
      studyPlan: cloud.profile.studyPlan ?? local.profile.studyPlan,
      onboardingDismissed:
        cloud.profile.onboardingDismissed || local.profile.onboardingDismissed,
    },
    completedUnitIds: Array.from(unitSet),
    completedStoryIds: Array.from(storySet),
    unitMastery: { ...local.unitMastery, ...cloud.unitMastery },
    xp: Math.max(cloud.xp, local.xp),
    dailyActivity: mergeDailyActivity(local.dailyActivity, cloud.dailyActivity),
    examAttempts: mergedExams,
  };
}

function loadProgress(storageKey: string): PersistedProgressData {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PersistedProgressData>;
    const completedUnitIds = Array.isArray(parsed.completedUnitIds) ? parsed.completedUnitIds : [];
    const completedStoryIds = Array.isArray(parsed.completedStoryIds) ? parsed.completedStoryIds : [];
    const examAttempts = Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [];
    const xp =
      typeof parsed.xp === 'number' && Number.isFinite(parsed.xp)
        ? parsed.xp
        : completedUnitIds.length * 25 + completedStoryIds.length * 20 + examAttempts.length * 40;
    return {
      profile: {
        avatarDataUrl: parsed.profile?.avatarDataUrl ?? null,
        bio: parsed.profile?.bio ?? '',
        onboarding: parsed.profile?.onboarding ?? null,
        studyPlan: parsed.profile?.studyPlan ?? null,
        onboardingDismissed: Boolean(parsed.profile?.onboardingDismissed),
      },
      completedUnitIds,
      completedStoryIds,
      unitMastery:
        parsed.unitMastery && typeof parsed.unitMastery === 'object'
          ? parsed.unitMastery
          : {},
      xp,
      dailyActivity:
        parsed.dailyActivity && typeof parsed.dailyActivity === 'object'
          ? parsed.dailyActivity
          : {},
      examAttempts,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export interface DayChartPoint {
  dateKey: string;
  label: string;
  reviews: number;
  minutes: number;
}

export interface ActivityCompletionResult {
  xpEarned: number;
  newStreakDays: number;
  streakExtendedToday: boolean;
}

interface ProgressContextValue {
  profile: UserProfileState;
  completedUnitIds: string[];
  completedStoryIds: string[];
  unitMastery: Record<string, UnitMasteryRecord>;
  xp: number;
  examAttempts: ExamAttemptRecord[];
  dailyActivity: Record<string, DailyActivityEntry>;
  streakDays: number;
  todayReviews: number;
  todayMinutes: number;
  todayAccuracyPercent: number | null;
  totalReviews: number;
  totalMinutes: number;
  overallAccuracyPercent: number | null;
  last7Days: DayChartPoint[];
  saveOnboarding: (onboarding: OnboardingProfile, studyPlan: StudyPlan) => void;
  dismissOnboarding: () => void;
  updateProfile: (patch: { avatarDataUrl?: string | null; bio?: string }) => void;
  logReview: (isCorrect: boolean, minutesDelta?: number) => void;
  completeUnit: (
    unitId: string,
    correct: number,
    total: number,
    minutesSpent: number
  ) => ActivityCompletionResult;
  completeStory: (
    storyId: string,
    correct: number,
    total: number,
    minutesSpent: number
  ) => ActivityCompletionResult;
  saveExamAttempt: (attempt: Omit<ExamAttemptRecord, 'id' | 'completedAt'>) => ExamAttemptRecord;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({
  userId,
  isCloudUser = false,
  children,
}: {
  userId: string;
  isCloudUser?: boolean;
  children: React.ReactNode;
}) {
  const storageKey = `${STORAGE_PREFIX}_${userId || 'guest_local'}`;
  const [data, setData] = useState<PersistedProgressData>(() => loadProgress(storageKey));
  const cloudHydratedRef = useRef(false);

  useEffect(() => {
    cloudHydratedRef.current = false;
    const localSnapshot = loadProgress(storageKey);
    setData(localSnapshot);

    if (!isCloudUser || !userId) return;

    let cancelled = false;
    void loadCloudProgress(userId)
      .then((cloud) => {
        if (cancelled) return;
        if (cloud) {
          setData(mergeProgressData(localSnapshot, cloud));
        } else if (
          localSnapshot.xp > 0 ||
          localSnapshot.completedUnitIds.length > 0 ||
          localSnapshot.profile.onboarding
        ) {
          void saveCloudProgress(userId, localSnapshot).catch(() => undefined);
        }
        cloudHydratedRef.current = true;
      })
      .catch((err) => {
        console.error('Progress cloud sync load error:', err);
        cloudHydratedRef.current = true;
      });

    return () => {
      cancelled = true;
    };
  }, [storageKey, isCloudUser, userId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }

    if (!isCloudUser || !userId || !cloudHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      void saveCloudProgress(userId, data).catch((err) => {
        console.error('Progress cloud sync save error:', err);
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [data, storageKey, isCloudUser, userId]);

  const saveOnboarding = useCallback((onboarding: OnboardingProfile, studyPlan: StudyPlan) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        onboarding,
        studyPlan,
        onboardingDismissed: true,
      },
    }));
  }, []);

  const dismissOnboarding = useCallback(() => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        onboardingDismissed: true,
      },
    }));
  }, []);

  const updateProfile = useCallback((patch: { avatarDataUrl?: string | null; bio?: string }) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  }, []);

  const logReview = useCallback((isCorrect: boolean, minutesDelta = 0.4) => {
    const key = getLocalDateKey();
    setData((prev) => {
      const existing = prev.dailyActivity[key] ?? { reviews: 0, minutes: 0, correct: 0, total: 0 };
      const xpGain = isCorrect ? 3 : 1;
      emitIslandPulse({
        kind: isCorrect ? 'xp' : 'word',
        title: isCorrect ? 'Верный ответ' : 'Повтор засчитан',
        badge: `+${xpGain} XP`,
        accent: isCorrect ? 'sky' : 'indigo',
        durationMs: 2200,
      });
      return {
        ...prev,
        xp: prev.xp + xpGain,
        dailyActivity: {
          ...prev.dailyActivity,
          [key]: {
            reviews: existing.reviews + 1,
            minutes: Number((existing.minutes + minutesDelta).toFixed(2)),
            correct: existing.correct + (isCorrect ? 1 : 0),
            total: existing.total + 1,
          },
        },
      };
    });
  }, []);

  const completeUnit = useCallback(
    (
      unitId: string,
      correct: number,
      total: number,
      minutesSpent: number
    ): ActivityCompletionResult => {
      const key = getLocalDateKey();
      const prevToday = data.dailyActivity[key];
      const streakExtendedToday = !prevToday || prevToday.reviews === 0;
      const xpEarned = 25 + correct * 3;
      const nextActivity: Record<string, DailyActivityEntry> = {
        ...data.dailyActivity,
        [key]: {
          reviews: (prevToday?.reviews ?? 0) + Math.max(1, total),
          minutes: Number(((prevToday?.minutes ?? 0) + Math.max(1, minutesSpent)).toFixed(2)),
          correct: (prevToday?.correct ?? 0) + correct,
          total: (prevToday?.total ?? 0) + Math.max(1, total),
        },
      };
      const newStreakDays = computeStreakDays(nextActivity);

      const nowIso = new Date().toISOString();
      setData((prev) => {
        const existing = prev.dailyActivity[key] ?? {
          reviews: 0,
          minutes: 0,
          correct: 0,
          total: 0,
        };
        const alreadyDone = prev.completedUnitIds.includes(unitId);
        const updatedMastery = computeMasteryUpdate(
          prev.unitMastery[unitId],
          correct,
          Math.max(1, total),
          nowIso
        );
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          completedUnitIds: alreadyDone
            ? prev.completedUnitIds
            : [...prev.completedUnitIds, unitId],
          unitMastery: {
            ...prev.unitMastery,
            [unitId]: updatedMastery,
          },
          dailyActivity: {
            ...prev.dailyActivity,
            [key]: {
              reviews: existing.reviews + Math.max(1, total),
              minutes: Number((existing.minutes + Math.max(1, minutesSpent)).toFixed(2)),
              correct: existing.correct + correct,
              total: existing.total + Math.max(1, total),
            },
          },
        };
      });

      emitIslandPulse({
        kind: streakExtendedToday ? 'streak' : 'lesson',
        title: streakExtendedToday ? `Серия: ${newStreakDays} дн.` : 'Урок завершён',
        badge: `+${xpEarned} XP`,
        accent: 'amber',
        durationMs: 4000,
      });

      return { xpEarned, newStreakDays, streakExtendedToday };
    },
    [data.dailyActivity]
  );

  const completeStory = useCallback(
    (
      storyId: string,
      correct: number,
      total: number,
      minutesSpent: number
    ): ActivityCompletionResult => {
      const key = getLocalDateKey();
      const prevToday = data.dailyActivity[key];
      const streakExtendedToday = !prevToday || prevToday.reviews === 0;
      const xpEarned = 20 + correct * 4;
      const nextActivity: Record<string, DailyActivityEntry> = {
        ...data.dailyActivity,
        [key]: {
          reviews: (prevToday?.reviews ?? 0) + Math.max(1, total),
          minutes: Number(((prevToday?.minutes ?? 0) + Math.max(1, minutesSpent)).toFixed(2)),
          correct: (prevToday?.correct ?? 0) + correct,
          total: (prevToday?.total ?? 0) + Math.max(1, total),
        },
      };
      const newStreakDays = computeStreakDays(nextActivity);

      setData((prev) => {
        const existing = prev.dailyActivity[key] ?? {
          reviews: 0,
          minutes: 0,
          correct: 0,
          total: 0,
        };
        const alreadyDone = prev.completedStoryIds.includes(storyId);
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          completedStoryIds: alreadyDone
            ? prev.completedStoryIds
            : [...prev.completedStoryIds, storyId],
          dailyActivity: {
            ...prev.dailyActivity,
            [key]: {
              reviews: existing.reviews + Math.max(1, total),
              minutes: Number((existing.minutes + Math.max(1, minutesSpent)).toFixed(2)),
              correct: existing.correct + correct,
              total: existing.total + Math.max(1, total),
            },
          },
        };
      });

      emitIslandPulse({
        kind: streakExtendedToday ? 'streak' : 'lesson',
        title: streakExtendedToday ? `Серия: ${newStreakDays} дн.` : 'История пройдена',
        badge: `+${xpEarned} XP`,
        accent: 'amber',
        durationMs: 4000,
      });

      return { xpEarned, newStreakDays, streakExtendedToday };
    },
    [data.dailyActivity]
  );

  const saveExamAttempt = useCallback(
    (attempt: Omit<ExamAttemptRecord, 'id' | 'completedAt'>): ExamAttemptRecord => {
      const record: ExamAttemptRecord = {
        ...attempt,
        id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        completedAt: new Date().toISOString(),
      };
      const key = getLocalDateKey();
      const minutes = Math.max(1, Math.round(attempt.durationSeconds / 60));
      const xpEarned = 25 + attempt.correctCount * 2;

      setData((prev) => {
        const existing = prev.dailyActivity[key] ?? {
          reviews: 0,
          minutes: 0,
          correct: 0,
          total: 0,
        };
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          examAttempts: [record, ...prev.examAttempts].slice(0, 50),
          dailyActivity: {
            ...prev.dailyActivity,
            [key]: {
              reviews: existing.reviews + attempt.totalCount,
              minutes: Number((existing.minutes + minutes).toFixed(2)),
              correct: existing.correct + attempt.correctCount,
              total: existing.total + attempt.totalCount,
            },
          },
        };
      });

      emitIslandPulse({
        kind: 'exam',
        title: 'Экзамен завершён',
        badge: `+${xpEarned} XP`,
        accent: 'emerald',
        durationMs: 4200,
      });

      return record;
    },
    []
  );

  const computed = useMemo(() => {
    const todayKey = getLocalDateKey();
    const today = data.dailyActivity[todayKey];
    const todayReviews = today?.reviews ?? 0;
    const todayMinutes = Math.round(today?.minutes ?? 0);
    const todayAccuracyPercent =
      today && today.total > 0 ? Math.round((today.correct / today.total) * 100) : null;

    let totalReviews = 0;
    let totalMinutesRaw = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;
    Object.values(data.dailyActivity).forEach((entry) => {
      totalReviews += entry.reviews;
      totalMinutesRaw += entry.minutes;
      totalCorrect += entry.correct;
      totalAnswered += entry.total;
    });

    const overallAccuracyPercent =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null;
    const streakDays = computeStreakDays(data.dailyActivity);

    const last7Days: DayChartPoint[] = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const dateKey = getLocalDateKey(d);
      const entry = data.dailyActivity[dateKey];
      last7Days.push({
        dateKey,
        label: String(d.getDate()),
        reviews: entry?.reviews ?? 0,
        minutes: Math.round(entry?.minutes ?? 0),
      });
    }

    return {
      streakDays,
      todayReviews,
      todayMinutes,
      todayAccuracyPercent,
      totalReviews,
      totalMinutes: Math.round(totalMinutesRaw),
      overallAccuracyPercent,
      last7Days,
    };
  }, [data.dailyActivity]);

  const value = useMemo<ProgressContextValue>(
    () => ({
      profile: data.profile,
      completedUnitIds: data.completedUnitIds,
      completedStoryIds: data.completedStoryIds,
      unitMastery: data.unitMastery,
      xp: data.xp,
      examAttempts: data.examAttempts,
      dailyActivity: data.dailyActivity,
      ...computed,
      saveOnboarding,
      dismissOnboarding,
      updateProfile,
      logReview,
      completeUnit,
      completeStory,
      saveExamAttempt,
    }),
    [
      data.profile,
      data.completedUnitIds,
      data.completedStoryIds,
      data.unitMastery,
      data.xp,
      data.examAttempts,
      data.dailyActivity,
      computed,
      saveOnboarding,
      dismissOnboarding,
      updateProfile,
      logReview,
      completeUnit,
      completeStory,
      saveExamAttempt,
    ]
  );

  return React.createElement(ProgressContext.Provider, { value }, children);
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside ProgressProvider');
  }
  return ctx;
}
