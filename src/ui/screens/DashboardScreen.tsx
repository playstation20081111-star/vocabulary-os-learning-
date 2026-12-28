import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Flame,
  GraduationCap,
  Layers,
  LayoutGrid,
  RotateCcw,
  User,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useProgress } from '../../app/ProgressContext';
import type { TodayStatsSnapshot } from '../../contracts/models';
import { computeGoalPercent, formatAccuracy } from '../../utils/dashboard-stats';
import { GoalRing } from '../components/GoalRing';
import { LiquidButton } from '../components/LiquidButton';
import { ThemeToggle } from '../components/ThemeToggle';
import { useI18n } from '../i18n';

export type PendingSectionKey = 'course' | 'library' | 'study' | 'review' | 'nmt';

interface DashboardScreenProps {
  stats: TodayStatsSnapshot;
  onOpenProfile: () => void;
  onOpenSwitcher: () => void;
  onSelectSection: (section: PendingSectionKey) => void;
}

export function DashboardScreen({
  stats,
  onOpenProfile,
  onOpenSwitcher,
  onSelectSection,
}: DashboardScreenProps) {
  const { user, preferences, toggleTheme } = useAuth();
  const { profile, totalReviews } = useProgress();
  const { dict } = useI18n();

  const displayName =
    user?.isGuest && user.displayName === 'Guest'
      ? dict.dashboard.guestName
      : user?.displayName ?? dict.dashboard.guestName;
  const isFirstVisit =
    totalReviews === 0 && stats.completedUnits === 0 && stats.streakDays === 0;
  const greetingText = isFirstVisit ? dict.dashboard.greetingFirst : dict.dashboard.greeting;
  const goalPercent = computeGoalPercent(stats.completedReviews, preferences.dailyGoalReviews);

  const quickActions: {
    key: PendingSectionKey;
    title: string;
    desc: string;
    Icon: typeof BookOpen;
  }[] = [
    {
      key: 'library',
      title: dict.dashboard.libraryTitle,
      desc: dict.dashboard.libraryDesc,
      Icon: BookOpen,
    },
    {
      key: 'study',
      title: dict.dashboard.studyTitle,
      desc: dict.dashboard.studyDesc,
      Icon: Layers,
    },
    {
      key: 'review',
      title: dict.dashboard.reviewTitle,
      desc: dict.dashboard.reviewDesc,
      Icon: RotateCcw,
    },
    {
      key: 'nmt',
      title: dict.nav.exams,
      desc: dict.dashboard.examsDesc,
      Icon: GraduationCap,
    },
  ];

  return (
    <div className="glass-stage-rise w-full flex flex-col gap-5 pb-28">
      {/* Compact iPhone 17 Pro Header — No Language Switcher */}
      <header className="w-full flex items-center justify-between gap-3 pt-1">
        <div className="flex flex-col min-w-0">
          <span className="text-[12.5px] font-medium text-[var(--ink-muted)] truncate">
            {greetingText}
          </span>
          <h1 className="font-display text-[24px] font-bold tracking-[-0.025em] leading-[1.15] text-[var(--ink-primary)] truncate">
            {displayName}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.nav.openSwitcher}
            title={dict.nav.openSwitcher}
            onClick={onOpenSwitcher}
            className="h-11 w-11 rounded-full p-0"
          >
            <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
          </LiquidButton>
          <ThemeToggle theme={preferences.theme} onToggle={toggleTheme} />
          <LiquidButton
            variant="glass"
            haptic="selection"
            aria-label={dict.nav.profile}
            title={dict.nav.profile}
            onClick={onOpenProfile}
            className="h-11 w-11 rounded-full p-0 overflow-hidden"
          >
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
            )}
          </LiquidButton>
        </div>
      </header>

      {/* Primary Hero Liquid Glass Card: Goal Ring + Streak + CTA */}
      <section className="liquid-glass-panel rounded-[30px] p-5 flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <GoalRing
            percent={goalPercent}
            done={goalPercent >= 100}
            size={84}
            label={dict.dashboard.goalLabel}
          />

          <div className="flex flex-col gap-1.5 min-w-0 flex-1">
            <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] leading-[1.2]">
              {dict.dashboard.continueTitle}
            </h2>
            <p className="text-[14px] font-semibold tabular-nums text-[var(--ink-secondary)]">
              {stats.completedReviews} / {preferences.dailyGoalReviews}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>
                  {stats.streakDays} {dict.dashboard.daysShort}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {stats.completedUnits}/{stats.totalUnits} {dict.dashboard.lessonsShort}
              </span>
            </div>
          </div>
        </div>

        <LiquidButton
          variant="primary"
          haptic="medium"
          onClick={() => onSelectSection('course')}
          className="h-12 w-full rounded-2xl text-[15px] font-semibold"
        >
          <span>{dict.dashboard.startLesson}</span>
          <ArrowRight className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
        </LiquidButton>
      </section>

      {/* Today at a Glance — 3-column Liquid Glass Stat Strip */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-display text-[15px] font-semibold text-[var(--ink-secondary)] px-1">
          {dict.dashboard.todayTitle}
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="liquid-glass-panel rounded-[22px] px-3 py-3.5 flex flex-col items-center gap-1 text-center">
            <span className="font-display text-[22px] font-bold tabular-nums leading-none text-[var(--ink-primary)]">
              {stats.dueCount}
            </span>
            <span className="text-[11.5px] font-medium text-[var(--ink-muted)] truncate max-w-full">
              {dict.dashboard.dueNow}
            </span>
          </div>

          <div className="liquid-glass-panel rounded-[22px] px-3 py-3.5 flex flex-col items-center gap-1 text-center">
            <span className="font-display text-[22px] font-bold tabular-nums leading-none text-[var(--ink-primary)]">
              {stats.minutesStudied}
            </span>
            <span className="text-[11.5px] font-medium text-[var(--ink-muted)] truncate max-w-full">
              {dict.dashboard.minutes}
            </span>
          </div>

          <div className="liquid-glass-panel rounded-[22px] px-3 py-3.5 flex flex-col items-center gap-1 text-center">
            <span className="font-display text-[22px] font-bold tabular-nums leading-none text-[var(--ink-primary)]">
              {formatAccuracy(stats.accuracyPercent)}
            </span>
            <span className="text-[11.5px] font-medium text-[var(--ink-muted)] truncate max-w-full">
              {dict.dashboard.accuracy}
            </span>
          </div>
        </div>
      </section>

      {/* Quick Practice — 2×2 Thumb-Friendly Liquid Glass Grid */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-display text-[15px] font-semibold text-[var(--ink-secondary)] px-1">
          {dict.dashboard.quickTitle}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {quickActions.map(({ key, title, desc, Icon }) => (
            <LiquidButton
              key={key}
              variant="glass"
              haptic="light"
              onClick={() => onSelectSection(key)}
              className="!flex-col !items-start !justify-between !whitespace-normal rounded-[24px] p-4 min-h-[112px] text-left w-full"
            >
              <div className="w-full flex items-center justify-between gap-2">
                <span className="h-9 w-9 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center shrink-0">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
              </div>

              <div className="flex flex-col gap-0.5 w-full mt-2">
                <span className="font-display text-[15px] font-bold text-[var(--ink-primary)] leading-tight truncate">
                  {title}
                </span>
                <span className="text-[12px] text-[var(--ink-muted)] leading-snug line-clamp-1">
                  {desc}
                </span>
              </div>
            </LiquidButton>
          ))}
        </div>
      </section>
    </div>
  );
}
