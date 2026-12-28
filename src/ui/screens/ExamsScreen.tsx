import { useMemo, useState } from 'react';
import { ExternalLink, GraduationCap, LayoutGrid, Play } from 'lucide-react';
import type { ExamCategory, ExamMode, ExamVariant } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { useProgress } from '../../app/ProgressContext';
import { EXAM_VARIANTS, OSVITA_ARCHIVE_URL } from '../../data/exams';
import { ExamRunner } from '../components/ExamRunner';
import { LiquidButton } from '../components/LiquidButton';
import { useI18n } from '../i18n';
import { FEATURE_COPY } from '../i18n/feature-copy';

interface ExamsScreenProps {
  onBack: () => void;
  onOpenSwitcher: () => void;
}

function renderSubtitleWithNoWrapScale(text: string) {
  const match = text.match(/(.*?)(100[–-]200)(.*)/);
  if (!match) return text;
  return (
    <>
      {match[1]}
      <span className="whitespace-nowrap">{match[2]}</span>
      {match[3]}
    </>
  );
}

export function ExamsScreen({ onOpenSwitcher }: ExamsScreenProps) {
  const { preferences } = useAuth();
  const { examAttempts } = useProgress();
  const { dict } = useI18n();
  const lang = preferences.uiLanguage;
  const copy = FEATURE_COPY[lang].exams;

  const [category, setCategory] = useState<ExamCategory | 'all'>('all');
  const [mode, setMode] = useState<ExamMode>('practice');
  const [activeExam, setActiveExam] = useState<ExamVariant | null>(null);

  const visibleExams = useMemo(
    () =>
      category === 'all'
        ? EXAM_VARIANTS
        : EXAM_VARIANTS.filter((item) => item.category === category),
    [category]
  );

  const bestByExam = useMemo(() => {
    const map = new Map<string, { percent: number; scaled: string }>();
    examAttempts.forEach((a) => {
      const prev = map.get(a.examId);
      if (!prev || a.percent > prev.percent) {
        map.set(a.examId, { percent: a.percent, scaled: a.scaledScoreLabel });
      }
    });
    return map;
  }, [examAttempts]);

  return (
    <div className="glass-stage-rise w-full flex flex-col gap-4 pb-28">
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

      {/* Mode & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="liquid-track rounded-2xl p-1 sm:w-[260px] shrink-0">
          <div className="relative grid grid-cols-2 w-full">
            <span
              aria-hidden="true"
              className="liquid-thumb absolute left-0 top-0 bottom-0 rounded-xl"
              style={{
                width: '50%',
                transform: `translateX(${mode === 'exam' ? '100%' : '0%'})`,
              }}
            />
            <button
              type="button"
              aria-pressed={mode === 'practice'}
              onClick={() => setMode('practice')}
              className={`relative z-10 h-10 rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
                mode === 'practice' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {copy.modePractice}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'exam'}
              onClick={() => setMode('exam')}
              className={`relative z-10 h-10 rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
                mode === 'exam' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {copy.modeExam}
            </button>
          </div>
        </div>

        {/* Category Filter */}
        <div className="no-scrollbar chip-scroll-fade flex items-center gap-1.5 overflow-x-auto pr-4 pb-0.5">
          {(['all', 'nmt', 'zno', 'international'] as const).map((cat) => (
            <LiquidButton
              key={cat}
              variant={category === cat ? 'primary' : 'glass'}
              haptic="selection"
              onClick={() => setCategory(cat)}
              className="h-9 rounded-full px-3.5 text-[12.5px] font-semibold whitespace-nowrap shrink-0"
            >
              {copy[cat]}
            </LiquidButton>
          ))}
        </div>
      </div>

      {/* Exam Cards */}
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visibleExams.map((exam) => {
          const best = bestByExam.get(exam.id);
          const sameTaskCount = exam.questions.length === exam.officialTaskCount;
          const qWord = lang === 'uk' ? 'завт.' : lang === 'ru' ? 'вопр.' : 'Q';
          const minWord = lang === 'uk' ? 'хв' : lang === 'ru' ? 'мин' : 'min';

          return (
            <li key={exam.id} className="liquid-glass-panel rounded-[26px] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="h-10 w-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <GraduationCap className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h2 className="font-display text-[16px] font-bold text-[var(--ink-primary)] leading-tight">
                      {exam.title[lang]}
                    </h2>
                    <p className="text-[12.5px] text-[var(--ink-secondary)] leading-snug">
                      {renderSubtitleWithNoWrapScale(exam.subtitle[lang])}
                    </p>
                    <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                      {exam.level} · {exam.questions.length} {qWord} · {exam.durationMinutes} {minWord}
                      {!sameTaskCount ? ` · ${exam.officialTaskCount} ${copy.officialCount}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-[var(--divider-hairline)]">
                <span className="text-[11.5px] leading-snug text-[var(--ink-muted)] tabular-nums">
                  {best ? `${copy.bestLabel}: ${best.scaled}` : exam.officialNote[lang]}
                </span>
                <LiquidButton
                  variant="primary"
                  haptic="medium"
                  onClick={() => setActiveExam(exam)}
                  className="h-10 w-full rounded-xl px-4 text-[13px] font-semibold"
                >
                  <Play className="w-3.5 h-3.5" strokeWidth={2.3} aria-hidden="true" />
                  <span>{copy.startBtn}</span>
                </LiquidButton>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Official Archive Attribution */}
      <section className="liquid-glass-panel rounded-[24px] p-4 flex flex-col gap-2">
        <p className="text-[12.5px] leading-[1.45] text-[var(--ink-secondary)]">
          {copy.sourceNote.split('zno.osvita.ua')[0]}
          <a
            href={OSVITA_ARCHIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--accent-primary)] underline underline-offset-2"
          >
            zno.osvita.ua
          </a>
          {copy.sourceNote.split('zno.osvita.ua')[1] ?? ''}
        </p>
        <a
          href={OSVITA_ARCHIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <span>{copy.archiveLink}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </section>

      {activeExam && (
        <ExamRunner
          exam={activeExam}
          mode={mode}
          onClose={() => setActiveExam(null)}
        />
      )}
    </div>
  );
}
