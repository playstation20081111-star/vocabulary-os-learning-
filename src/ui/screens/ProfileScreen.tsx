import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Flame,
  LayoutGrid,
  LogIn,
  LogOut,
  Pencil,
  RotateCcw,
  Settings,
  Target,
  Trash2,
} from 'lucide-react';
import type { LearningAnalyticsSummary } from '../../contracts/ecosystem';
import { TOTAL_ECOSYSTEM_LESSONS, type CefrLevel } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { fetchLearningAnalytics } from '../../app/ecosystemApi';
import { useProgress } from '../../app/ProgressContext';
import { useVocabulary } from '../../app/VocabularyContext';
import { triggerHaptic } from '../../utils/haptics';
import { ErrorLabSheet } from '../components/ErrorLabSheet';
import { LiquidButton } from '../components/LiquidButton';
import { useI18n } from '../i18n';
import { FEATURE_COPY } from '../i18n/feature-copy';

const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function compressImageToDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(null);
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

interface ProfileScreenProps {
  onBack: () => void;
  onOpenSwitcher: () => void;
  onOpenSettings: () => void;
  onRetakeSurvey: () => void;
}

export function ProfileScreen({
  onOpenSwitcher,
  onOpenSettings,
  onRetakeSurvey,
}: ProfileScreenProps) {
  const { user, preferences, updateDisplayName, signOut } = useAuth();
  const {
    profile,
    completedUnitIds,
    examAttempts,
    streakDays,
    totalReviews,
    totalMinutes,
    overallAccuracyPercent,
    last7Days,
    updateProfile,
  } = useProgress();
  const { entries, masteredCount } = useVocabulary();
  const { dict } = useI18n();
  const copy = FEATURE_COPY[preferences.uiLanguage].profile;
  const planCopy = FEATURE_COPY[preferences.uiLanguage].onboarding;
  const lang = preferences.uiLanguage;

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.displayName ?? '');
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [analytics, setAnalytics] = useState<LearningAnalyticsSummary | null>(null);
  const [errorLabOpen, setErrorLabOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchLearningAnalytics()
      .then(setAnalytics)
      .catch(() => {});
  }, []);

  const displayName =
    user?.isGuest && user.displayName === 'Guest'
      ? dict.dashboard.guestName
      : user?.displayName ?? dict.dashboard.guestName;

  const initials = useMemo(
    () =>
      displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'A',
    [displayName]
  );

  const learningCount = useMemo(
    () => entries.filter((e) => e.status === 'learning').length,
    [entries]
  );

  const cefrBreakdown = useMemo(
    () =>
      CEFR_ORDER.map((level) => {
        const subset = entries.filter((e) => e.cefr === level);
        const mastered = subset.filter((e) => e.status === 'mastered').length;
        return {
          level,
          total: subset.length,
          mastered,
          pct: subset.length > 0 ? Math.round((mastered / subset.length) * 100) : 0,
        };
      }),
    [entries]
  );

  const maxWeekReviews = useMemo(
    () => Math.max(1, ...last7Days.map((d) => d.reviews)),
    [last7Days]
  );

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    if (dataUrl) {
      updateProfile({ avatarDataUrl: dataUrl });
      triggerHaptic('success');
    }
    event.target.value = '';
  };

  const handleSaveEdit = () => {
    if (nameDraft.trim()) {
      updateDisplayName(nameDraft);
    }
    updateProfile({ bio: bioDraft.trim().slice(0, 140) });
    setEditing(false);
    triggerHaptic('success');
  };

  const errorLabTitle =
    lang === 'uk'
      ? 'Робота над помилками'
      : lang === 'ru'
      ? 'Работа над ошибками'
      : 'Mistakes review';

  return (
    <div className="glass-stage-rise w-full flex flex-col gap-4 pb-32">
      {/* Header (Root screen: no redundant back button) */}
      <header className="w-full flex items-center justify-between gap-2 pt-1">
        <h1 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] truncate">
          {copy.title}
        </h1>

        <LiquidButton
          variant="glass"
          haptic="light"
          aria-label={dict.nav.openSwitcher}
          onClick={onOpenSwitcher}
          className="h-11 w-11 rounded-full p-0 shrink-0"
        >
          <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
        </LiquidButton>
      </header>

      {/* Top Row on Desktop: Identity Card + Personal Study Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <section className="liquid-glass-panel rounded-[30px] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="h-[72px] w-[72px] rounded-full overflow-hidden border-2 border-[var(--glass-border)] bg-[var(--accent-soft)] flex items-center justify-center shadow-sm">
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-[24px] font-bold text-[var(--accent-primary)]">
                    {initials}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={copy.changePhoto}
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-md cursor-pointer border-2 border-white dark:border-slate-900"
              >
                <Camera className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>

            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-display text-[20px] font-bold text-[var(--ink-primary)] truncate">
                  {displayName}
                </h2>
              </div>
              <p className="text-[12.5px] text-[var(--ink-muted)] truncate">
                {user?.email
                  ? user.email
                  : user?.isGuest
                    ? dict.settings.guestLabel
                    : copy.guestBadge}
                {profile.studyPlan
                  ? ` · ${profile.studyPlan.startLevel} → ${profile.studyPlan.targetLevel}`
                  : ''}
              </p>
              {profile.bio && (
                <p className="text-[13px] text-[var(--ink-secondary)] leading-snug mt-0.5">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          {editing ? (
            <div className="flex flex-col gap-3 pt-2 border-t border-[var(--divider-hairline)]">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                  {copy.nameLabel}
                </span>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="liquid-input h-11 w-full rounded-2xl px-3.5 text-[14px]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                  {copy.bioLabel}
                </span>
                <input
                  type="text"
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder={copy.bioPlaceholder}
                  className="liquid-input h-11 w-full rounded-2xl px-3.5 text-[14px]"
                />
              </label>
              <div className="flex items-center gap-2">
                <LiquidButton
                  variant="primary"
                  haptic="medium"
                  onClick={handleSaveEdit}
                  className="h-11 flex-1 rounded-2xl text-[14px] font-semibold"
                >
                  <Check className="w-4 h-4" strokeWidth={2.3} aria-hidden="true" />
                  {copy.saveProfile}
                </LiquidButton>
                <LiquidButton
                  variant="glass"
                  haptic="light"
                  onClick={() => setEditing(false)}
                  className="h-11 rounded-2xl px-4 text-[14px] font-semibold"
                >
                  {copy.cancel}
                </LiquidButton>
              </div>
              {profile.avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    updateProfile({ avatarDataUrl: null });
                    triggerHaptic('light');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-rose-600 dark:text-rose-400 cursor-pointer py-1"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy.removePhoto}
                </button>
              )}
            </div>
          ) : (
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => {
                setNameDraft(displayName);
                setBioDraft(profile.bio);
                setEditing(true);
              }}
              className="h-10 w-full rounded-2xl text-[13.5px] font-semibold"
            >
              <Pencil className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              {copy.editProfile}
            </LiquidButton>
          )}
        </section>

        {/* Personalized Study Plan Card */}
        <section className="liquid-glass-panel rounded-[30px] p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[17px] font-bold text-[var(--ink-primary)]">
                {copy.planTitle}
              </h2>
              {profile.studyPlan && (
                <span className="text-[12px] font-semibold text-[var(--accent-primary)] tabular-nums">
                  {profile.studyPlan.startLevel} → {profile.studyPlan.targetLevel} ·{' '}
                  {profile.studyPlan.dailyMinutes}m
                </span>
              )}
            </div>

            {profile.studyPlan ? (
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {planCopy.tracks[profile.studyPlan.trackKey]} ·{' '}
                <span className="tabular-nums">
                  {profile.studyPlan.dailyWordTarget} {planCopy.wordsDay}
                </span>
              </p>
            ) : (
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {copy.noPlanSub}
              </p>
            )}
          </div>

          <LiquidButton
            variant={profile.studyPlan ? 'glass' : 'primary'}
            haptic="light"
            onClick={onRetakeSurvey}
            className="h-11 w-full rounded-2xl text-[13.5px] font-semibold"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            {profile.studyPlan ? copy.retakeSurvey : copy.noPlanTitle}
          </LiquidButton>
        </section>
      </div>

      {/* Learning Statistics Grid */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-display text-[15px] font-semibold text-[var(--ink-secondary)] px-1">
          {copy.statsTitle}
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[20px] font-bold tabular-nums text-[var(--ink-primary)] inline-flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-500" strokeWidth={2.2} aria-hidden="true" />
              {streakDays}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.streak}</span>
          </div>
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[20px] font-bold tabular-nums text-[var(--ink-primary)]">
              {entries.length}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.totalWords}</span>
          </div>
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[20px] font-bold tabular-nums text-[var(--ink-primary)]">
              {masteredCount}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.mastered}</span>
          </div>

          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[20px] font-bold tabular-nums text-[var(--ink-primary)]">
              {totalReviews}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.reviewsTotal}</span>
          </div>
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[20px] font-bold tabular-nums text-[var(--ink-primary)]">
              {totalMinutes}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.minutesTotal}</span>
          </div>
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[20px] font-bold tabular-nums text-[var(--ink-primary)]">
              {overallAccuracyPercent !== null ? `${overallAccuracyPercent}%` : '—'}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.accuracy}</span>
          </div>

          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[18px] font-bold tabular-nums text-[var(--ink-primary)]">
              {completedUnitIds.length}/{TOTAL_ECOSYSTEM_LESSONS}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.unitsDone}</span>
          </div>
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[18px] font-bold tabular-nums text-[var(--ink-primary)]">
              {examAttempts.length}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.examsDone}</span>
          </div>
          <div className="liquid-glass-panel rounded-[22px] p-3 flex flex-col items-center text-center gap-0.5">
            <span className="font-display text-[18px] font-bold tabular-nums text-[var(--ink-primary)]">
              {learningCount}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{copy.learning}</span>
          </div>
        </div>
      </section>

      {/* Charts Row on Desktop: 7-Day Activity & CEFR Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="liquid-glass-panel rounded-[28px] p-4 flex flex-col gap-3">
          <h2 className="font-display text-[14.5px] font-bold text-[var(--ink-primary)]">
            {copy.weekChartTitle}
          </h2>
          <div className="grid grid-cols-7 gap-2 items-end h-[88px] pt-2">
            {last7Days.map((day) => {
              const pct = day.reviews > 0 ? Math.max(12, Math.round((day.reviews / maxWeekReviews) * 100)) : 6;
              return (
                <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-semibold text-[var(--ink-muted)] tabular-nums">
                    {day.reviews > 0 ? day.reviews : ''}
                  </span>
                  <div className="w-full h-[52px] rounded-xl bg-[var(--divider-hairline)]/60 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-xl transition-all duration-300 ${
                        day.reviews > 0 ? 'bg-[var(--accent-primary)]' : 'bg-transparent'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10.5px] font-medium text-[var(--ink-muted)] tabular-nums">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="liquid-glass-panel rounded-[28px] p-4 flex flex-col gap-2.5">
          <h2 className="font-display text-[14.5px] font-bold text-[var(--ink-primary)]">
            {copy.cefrChartTitle}
          </h2>
          <div className="flex flex-col gap-2">
            {cefrBreakdown.map((row) => (
              <div key={row.level} className="flex items-center gap-2.5">
                <span className="w-7 text-[12px] font-bold text-[var(--ink-primary)] tabular-nums">
                  {row.level}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-[var(--divider-hairline)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-12 text-right text-[11.5px] font-medium text-[var(--ink-muted)] tabular-nums">
                  {row.mastered}/{row.total}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Actions Row (Clean, User-Facing Only) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <LiquidButton
          variant="glass"
          haptic="light"
          onClick={onOpenSettings}
          className="h-12 w-full rounded-2xl text-[14px] font-semibold"
        >
          <Settings className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span>{copy.openSettings}</span>
        </LiquidButton>

        <LiquidButton
          variant="glass"
          haptic="light"
          onClick={() => setErrorLabOpen(true)}
          className="h-12 w-full rounded-2xl text-[14px] font-semibold"
        >
          <Target className="w-4 h-4 text-amber-500" strokeWidth={2} aria-hidden="true" />
          <span>
            {analytics && (analytics.openErrorsCount > 0 || analytics.resolvedErrorsCount > 0)
              ? `${errorLabTitle} (${analytics.openErrorsCount})`
              : errorLabTitle}
          </span>
        </LiquidButton>
      </div>

      {user?.isGuest ? (
        <LiquidButton
          variant="primary"
          haptic="medium"
          onClick={signOut}
          className="h-12 w-full rounded-2xl text-[14px] font-semibold"
        >
          <LogIn className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span>{copy.guestSignIn}</span>
        </LiquidButton>
      ) : (
        <LiquidButton
          variant="subtle"
          haptic="medium"
          onClick={signOut}
          className="h-11 w-full rounded-2xl text-[13.5px] font-semibold text-rose-600 dark:text-rose-400"
        >
          <LogOut className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span>{copy.signOut}</span>
        </LiquidButton>
      )}

      <ErrorLabSheet
        open={errorLabOpen}
        onClose={() => setErrorLabOpen(false)}
        onChanged={() => {
          fetchLearningAnalytics().then(setAnalytics).catch(() => {});
        }}
      />
    </div>
  );
}
