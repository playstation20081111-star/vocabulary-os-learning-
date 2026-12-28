import {
  BookOpen,
  CheckCircle2,
  ChevronUp,
  Flame,
  GraduationCap,
  Layers,
  Moon,
  RefreshCw,
  Sparkles,
  Square,
  Sun,
  Volume2,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../app/AuthContext';
import {
  dismissIslandPulse,
  getIslandState,
  setIslandMedia,
  subscribeIsland,
  type IslandAccent,
  type IslandState,
} from '../../app/dynamic-island-bus';
import {
  applyAppUpdate,
  getUpdateState,
  subscribeUpdateState,
  type AppUpdateState,
} from '../../app/pwa-updater';
import { speakEnglish, stopSpeaking } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import type { AppRoute, UiLanguage } from '../../contracts/models';
import { computeGoalPercent } from '../../utils/dashboard-stats';
import { triggerHaptic } from '../../utils/haptics';

interface AuraDynamicIslandProps {
  isSignedIn: boolean;
  streakDays?: number;
  xp?: number;
  todayReviews?: number;
  dailyGoal?: number;
  dueCount?: number;
  onNavigate?: (route: AppRoute, options?: { startReview?: boolean }) => void;
  onContinueGuest?: () => void;
}

const ISLAND_COPY: Record<
  UiLanguage,
  {
    liveTitle: string;
    daysShort: string;
    dailyGoal: string;
    dueWords: string;
    wordOfDay: string;
    listen: string;
    nextWord: string;
    stopAudio: string;
    lessonBtn: string;
    reviewBtn: string;
    examBtn: string;
    guestBtn: string;
    themeBtn: string;
    collapseAria: string;
    expandAria: string;
    playingNow: string;
    updateBanner: string;
    updateApply: string;
  }
> = {
  ru: {
    liveTitle: 'AURA Live',
    daysShort: 'дн.',
    dailyGoal: 'Цель дня',
    dueWords: 'на повтор',
    wordOfDay: 'Слово дня',
    listen: 'Озвучить',
    nextWord: 'Другое',
    stopAudio: 'Стоп',
    lessonBtn: 'Урок',
    reviewBtn: 'Повтор',
    examBtn: 'НМТ',
    guestBtn: 'Без входа',
    themeBtn: 'Тема',
    collapseAria: 'Свернуть Dynamic Island',
    expandAria: 'Открыть Dynamic Island',
    playingNow: 'Сейчас звучит',
    updateBanner: 'Доступно обновление AURA',
    updateApply: 'Обновить',
  },
  uk: {
    liveTitle: 'AURA Live',
    daysShort: 'дн.',
    dailyGoal: 'Ціль дня',
    dueWords: 'на повтор',
    wordOfDay: 'Слово дня',
    listen: 'Озвучити',
    nextWord: 'Інше',
    stopAudio: 'Стоп',
    lessonBtn: 'Урок',
    reviewBtn: 'Повтор',
    examBtn: 'НМТ',
    guestBtn: 'Без входу',
    themeBtn: 'Тема',
    collapseAria: 'Згорнути Dynamic Island',
    expandAria: 'Відкрити Dynamic Island',
    playingNow: 'Зараз звучить',
    updateBanner: 'Доступне оновлення AURA',
    updateApply: 'Оновити',
  },
  en: {
    liveTitle: 'AURA Live',
    daysShort: 'd',
    dailyGoal: 'Daily goal',
    dueWords: 'due',
    wordOfDay: 'Word of the day',
    listen: 'Speak',
    nextWord: 'Next',
    stopAudio: 'Stop',
    lessonBtn: 'Lesson',
    reviewBtn: 'Review',
    examBtn: 'Exam',
    guestBtn: 'Guest',
    themeBtn: 'Theme',
    collapseAria: 'Collapse Dynamic Island',
    expandAria: 'Expand Dynamic Island',
    playingNow: 'Playing now',
    updateBanner: 'AURA update ready',
    updateApply: 'Update',
  },
};

function accentRingClass(accent: IslandAccent | undefined): string {
  switch (accent) {
    case 'amber':
      return 'ring-1 ring-amber-400/50 shadow-[0_14px_34px_-8px_rgba(245,158,11,0.45)]';
    case 'emerald':
      return 'ring-1 ring-emerald-400/50 shadow-[0_14px_34px_-8px_rgba(16,185,129,0.45)]';
    case 'indigo':
      return 'ring-1 ring-indigo-400/50 shadow-[0_14px_34px_-8px_rgba(99,102,241,0.45)]';
    case 'rose':
      return 'ring-1 ring-rose-400/50 shadow-[0_14px_34px_-8px_rgba(244,63,94,0.45)]';
    default:
      return 'ring-1 ring-sky-400/45 shadow-[0_14px_34px_-8px_rgba(14,165,233,0.42)]';
  }
}

function PulseIcon({ kind }: { kind: NonNullable<IslandState['pulse']>['kind'] }) {
  switch (kind) {
    case 'streak':
    case 'goal':
      return <Flame className="w-4 h-4 text-amber-400 island-flame shrink-0" aria-hidden="true" />;
    case 'xp':
      return <Zap className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />;
    case 'word':
      return <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />;
    case 'audio':
      return <Volume2 className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />;
    case 'lesson':
    case 'exam':
      return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />;
    case 'update':
      return <RefreshCw className="w-4 h-4 text-sky-300 animate-spin shrink-0" aria-hidden="true" />;
    case 'theme':
      return <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />;
  }
}

function WaveEqualizer({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-end gap-[2.5px] shrink-0 ${compact ? 'h-3.5' : 'h-4'}`}
      aria-hidden="true"
    >
      <span
        className="w-[2.5px] h-full rounded-full bg-sky-400 island-wave-bar"
        style={{ animationDelay: '0ms' }}
      />
      <span
        className="w-[2.5px] h-full rounded-full bg-cyan-300 island-wave-bar"
        style={{ animationDelay: '180ms' }}
      />
      <span
        className="w-[2.5px] h-full rounded-full bg-blue-400 island-wave-bar"
        style={{ animationDelay: '340ms' }}
      />
      <span
        className="w-[2.5px] h-full rounded-full bg-sky-300 island-wave-bar"
        style={{ animationDelay: '110ms' }}
      />
    </span>
  );
}

export function AuraDynamicIsland({
  isSignedIn,
  streakDays = 0,
  xp = 0,
  todayReviews = 0,
  dailyGoal = 20,
  dueCount = 0,
  onNavigate,
  onContinueGuest,
}: AuraDynamicIslandProps) {
  const { preferences, toggleTheme } = useAuth();
  const { entries } = useVocabulary();
  const [island, setIsland] = useState<IslandState>(() => getIslandState());
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => getUpdateState());
  const [expanded, setExpanded] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);

  const lang = preferences.uiLanguage;
  const t = ISLAND_COPY[lang];

  useEffect(() => {
    const unsubIsland = subscribeIsland(setIsland);
    const unsubUpdate = subscribeUpdateState(setUpdateState);
    return () => {
      unsubIsland();
      unsubUpdate();
    };
  }, []);

  // Pick a real learning/new word for the interactive "Word of the day" slot
  const wordCandidates = useMemo(() => {
    const active = entries.filter((e) => e.status !== 'mastered');
    return active.length > 0 ? active.slice(0, 30) : entries.slice(0, 30);
  }, [entries]);

  const wordOfDay =
    wordCandidates.length > 0 ? wordCandidates[wordIndex % wordCandidates.length] : null;

  const wordTranslation = wordOfDay
    ? lang === 'uk'
      ? wordOfDay.translationUk
      : lang === 'en'
      ? wordOfDay.exampleEn || wordOfDay.cefr
      : wordOfDay.translationRu
    : '';

  const goalPct = computeGoalPercent(todayReviews, dailyGoal);
  const hasPulse = Boolean(island.pulse);
  const hasMedia = Boolean(island.media?.active);
  const hasSession = Boolean(island.session?.active);

  const handleToggleExpand = () => {
    triggerHaptic(expanded ? 'light' : 'selection');
    if (hasPulse) dismissIslandPulse();
    setExpanded((prev) => !prev);
  };

  const handleSpeakWord = () => {
    if (!wordOfDay) return;
    triggerHaptic('selection');
    speakEnglish(wordOfDay.english, preferences.accent, 0.92);
  };

  const handleStopMedia = () => {
    triggerHaptic('light');
    stopSpeaking();
    setIslandMedia(null);
  };

  return (
    <>
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => {
            triggerHaptic('light');
            setExpanded(false);
          }}
          className="fixed inset-0 z-[65] bg-slate-950/25 backdrop-blur-[2px]"
        />
      )}

      <div
        className={`fixed left-0 right-0 top-[max(env(safe-area-inset-top),8px)] flex justify-center px-3 pointer-events-none ${
          expanded || hasPulse ? 'z-[75]' : 'z-40'
        }`}
      >
        {expanded ? (
          <section
            aria-label={t.liveTitle}
            className="island-expand-in pointer-events-auto w-full max-w-[376px] rounded-[28px] bg-[#090e1a]/95 text-white border border-white/15 shadow-[0_24px_56px_-12px_rgba(2,6,23,0.75),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl p-4 flex flex-col gap-3"
          >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-7 w-7 rounded-full bg-amber-500/18 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <Flame
                    className={`w-4 h-4 text-amber-400 ${streakDays > 0 ? 'island-flame' : ''}`}
                    aria-hidden="true"
                  />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="font-display text-[13.5px] font-bold tracking-[-0.01em] text-white leading-tight truncate">
                    {isSignedIn
                      ? `${streakDays} ${t.daysShort} · ${xp} XP`
                      : t.liveTitle}
                  </span>
                  <span className="text-[11px] text-slate-300 leading-tight truncate">
                    {isSignedIn
                      ? `${t.dailyGoal}: ${todayReviews}/${dailyGoal} · ${dueCount} ${t.dueWords}`
                      : 'AURA ENGLISH'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                aria-label={t.collapseAria}
                onClick={() => {
                  triggerHaptic('light');
                  setExpanded(false);
                }}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/18 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* In-App Update Ready Banner */}
            {updateState.updateAvailable && (
              <div className="rounded-2xl bg-sky-500/18 border border-sky-400/35 px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-white truncate">
                  {t.updateBanner}
                </span>
                <button
                  type="button"
                  disabled={updateState.updating}
                  onClick={() => {
                    triggerHaptic('success');
                    void applyAppUpdate();
                  }}
                  className="h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${updateState.updating ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t.updateApply}</span>
                </button>
              </div>
            )}

            {/* Live Media Waveform if playing */}
            {hasMedia && island.media && (
              <div className="rounded-2xl bg-sky-500/14 border border-sky-400/25 px-3 py-2 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <WaveEqualizer />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-semibold text-sky-300 leading-tight">
                      {t.playingNow}
                    </span>
                    <span className="text-[12.5px] font-medium text-white truncate">
                      {island.media.title}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStopMedia}
                  className="h-8 px-2.5 rounded-xl bg-white/14 hover:bg-white/22 text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>{t.stopAudio}</span>
                </button>
              </div>
            )}

            {/* Progress Bar (when signed in) */}
            {isSignedIn && (
              <div className="flex flex-col gap-1.5">
                <div className="h-2 w-full rounded-full bg-white/12 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      goalPct >= 100
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                        : 'bg-gradient-to-r from-amber-400 via-sky-400 to-blue-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(goalPct > 0 ? 8 : 0, goalPct))}%` }}
                  />
                </div>
              </div>
            )}

            {/* Interactive Word of the Day Mini-Card */}
            {wordOfDay && (
              <div className="rounded-2xl bg-white/8 border border-white/12 p-3 flex items-center justify-between gap-2.5">
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="text-[10px] font-semibold text-sky-300">
                    {t.wordOfDay} · {wordOfDay.cefr}
                  </span>
                  <div className="flex items-baseline gap-1.5 min-w-0">
                    <span className="font-display text-[15px] font-bold text-white truncate">
                      {wordOfDay.english}
                    </span>
                    {wordOfDay.ipa && (
                      <span className="font-mono text-[11px] text-slate-300 shrink-0">
                        {wordOfDay.ipa}
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] text-slate-200 truncate">{wordTranslation}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={t.listen}
                    onClick={handleSpeakWord}
                    className="h-9 w-9 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t.nextWord}
                    onClick={() => {
                      triggerHaptic('selection');
                      setWordIndex((prev) => prev + 1);
                    }}
                    className="h-9 w-9 rounded-full bg-white/12 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Quick Actions Row */}
            <div className="grid grid-cols-4 gap-1.5">
              {isSignedIn && onNavigate ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setExpanded(false);
                      onNavigate('study');
                    }}
                    className="h-10 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-semibold text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.lessonBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setExpanded(false);
                      onNavigate('study', { startReview: true });
                    }}
                    className="h-10 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-semibold text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.reviewBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setExpanded(false);
                      onNavigate('exams');
                    }}
                    className="h-10 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-semibold text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.examBtn}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('success');
                    setExpanded(false);
                    onContinueGuest?.();
                  }}
                  className="col-span-3 h-10 rounded-xl bg-sky-500 hover:bg-sky-400 text-[12.5px] font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.guestBtn}</span>
                </button>
              )}

              <button
                type="button"
                aria-label={t.themeBtn}
                onClick={() => {
                  triggerHaptic('selection');
                  toggleTheme();
                }}
                className="h-10 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-semibold text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                {preferences.theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{t.themeBtn}</span>
              </button>
            </div>
          </section>
        ) : (
          <button
            type="button"
            aria-label={t.expandAria}
            onClick={handleToggleExpand}
            className={`pointer-events-auto cursor-pointer min-h-[38px] max-w-[356px] rounded-full bg-[#090e1a]/92 text-white border border-white/15 backdrop-blur-2xl px-3.5 py-1.5 flex items-center gap-2.5 transition-transform duration-200 active:scale-95 ${
              hasPulse
                ? `island-pulse-pop ${accentRingClass(island.pulse?.accent)}`
                : hasMedia
                ? 'ring-1 ring-sky-400/45 shadow-[0_12px_28px_-10px_rgba(14,165,233,0.45)]'
                : 'shadow-[0_12px_28px_-10px_rgba(2,6,23,0.55),inset_0_1px_0_rgba(255,255,255,0.2)]'
            }`}
          >
            {hasPulse && island.pulse ? (
              <>
                <PulseIcon kind={island.pulse.kind} />
                <span className="text-[12px] font-semibold text-white truncate max-w-[190px]">
                  {island.pulse.title}
                </span>
                {(island.pulse.badge || island.pulse.subtitle) && (
                  <span className="text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                    {island.pulse.badge ?? island.pulse.subtitle}
                  </span>
                )}
              </>
            ) : hasMedia && island.media ? (
              <>
                <WaveEqualizer compact />
                <span className="text-[12px] font-semibold text-white truncate max-w-[180px]">
                  {island.media.title}
                </span>
                <span className="text-[11px] font-bold text-sky-300 whitespace-nowrap shrink-0">
                  {streakDays > 0 ? `🔥 ${streakDays}` : 'Audio'}
                </span>
              </>
            ) : hasSession && island.session ? (
              <>
                <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="text-[12px] font-semibold text-white truncate max-w-[150px]">
                  {island.session.title}
                </span>
                <span className="text-[11px] font-bold text-sky-300 tabular-nums whitespace-nowrap shrink-0">
                  {island.session.current}/{island.session.total}
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 shrink-0">
                  <Flame
                    className={`w-3.5 h-3.5 text-amber-400 ${streakDays > 0 ? 'island-flame' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="text-[12px] font-bold tabular-nums text-white">
                    {isSignedIn ? `${streakDays}${t.daysShort}` : 'AURA'}
                  </span>
                </span>
                <span className="h-3 w-px bg-white/20 shrink-0" aria-hidden="true" />
                {isSignedIn ? (
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tabular-nums text-slate-200 whitespace-nowrap">
                    <Zap className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
                    <span>
                      {todayReviews}/{dailyGoal}
                    </span>
                  </span>
                ) : (
                  <span className="text-[11.5px] font-medium text-sky-200 truncate max-w-[140px]">
                    {wordOfDay ? wordOfDay.english : t.liveTitle}
                  </span>
                )}
              </>
            )}
          </button>
        )}
      </div>
    </>
  );
}
