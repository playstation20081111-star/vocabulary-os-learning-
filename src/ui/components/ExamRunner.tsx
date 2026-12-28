import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Flag, X } from 'lucide-react';
import type { ExamMode, ExamVariant, ExamVisualCard } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { useProgress } from '../../app/ProgressContext';
import {
  computePercent,
  formatCountdown,
  formatScaledExamScore,
} from '../../utils/exam-scoring';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';
import { FEATURE_COPY } from '../i18n/feature-copy';

function VisualPoster({ visual }: { visual: ExamVisualCard }) {
  return (
    <div className="rounded-2xl border-2 border-[var(--accent-primary)]/30 bg-gradient-to-br from-amber-50 to-white dark:from-slate-800/90 dark:to-slate-900/90 p-4 flex flex-col gap-2 shadow-sm">
      <span className="text-[10.5px] font-bold tracking-[0.08em] uppercase text-[var(--accent-primary)]">
        {visual.badge}
      </span>
      <h4 className="font-display text-[17px] font-bold text-[var(--ink-primary)] leading-snug">
        {visual.title}
      </h4>
      <ul className="flex flex-col gap-1 text-[13px] text-[var(--ink-secondary)]">
        {visual.lines.map((line) => (
          <li key={line}>• {line}</li>
        ))}
      </ul>
      {visual.footer && (
        <p className="text-[12px] font-semibold text-[var(--ink-primary)] pt-2 border-t border-[var(--divider-hairline)]">
          {visual.footer}
        </p>
      )}
    </div>
  );
}

interface ExamRunnerProps {
  exam: ExamVariant;
  mode: ExamMode;
  onClose: () => void;
}

export function ExamRunner({ exam, mode, onClose }: ExamRunnerProps) {
  const { preferences } = useAuth();
  const { saveExamAttempt } = useProgress();
  const lang = preferences.uiLanguage;
  const copy = FEATURE_COPY[lang].exams;

  const totalSeconds = exam.durationMinutes * 60;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [submitted, setSubmitted] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const currentQ = exam.questions[index];

  const correctCount = useMemo(
    () => exam.questions.filter((q) => answers[q.id] === q.correctIndex).length,
    [exam.questions, answers]
  );

  const finishExam = () => {
    if (submitted) return;
    setSubmitted(true);
    const elapsed = Math.max(5, totalSeconds - secondsLeft);
    const percent = computePercent(correctCount, exam.questions.length);
    const scaledScoreLabel = formatScaledExamScore(
      exam.category,
      exam.id,
      correctCount,
      exam.questions.length
    );
    saveExamAttempt({
      examId: exam.id,
      category: exam.category,
      mode,
      correctCount,
      totalCount: exam.questions.length,
      percent,
      scaledScoreLabel,
      durationSeconds: elapsed,
    });
    triggerHaptic('success');
  };

  useEffect(() => {
    if (mode !== 'exam' || submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, submitted]);

  useEffect(() => {
    if (mode === 'exam' && secondsLeft === 0 && !submitted) {
      finishExam();
    }
  }, [mode, secondsLeft, submitted]);

  const basePartLabel =
    currentQ.part === 'reading'
      ? copy.readingPart
      : currentQ.part === 'use_of_english'
      ? copy.usePart
      : currentQ.part === 'vocabulary'
      ? copy.vocabPart
      : copy.grammarPart;
  const taskWord = lang === 'uk' ? 'Завдання' : lang === 'ru' ? 'Задание' : 'Task';
  const partLabel = currentQ.taskGroup
    ? `${taskWord} ${currentQ.taskGroup} · ${basePartLabel}`
    : basePartLabel;

  const selected = answers[currentQ.id];
  const showInstantFeedback = (mode === 'practice' && selected !== undefined) || reviewing;

  const handleSelectOption = (optIdx: number) => {
    if (submitted && !reviewing) return;
    if (mode === 'practice' && selected !== undefined) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
    if (mode === 'practice') {
      triggerHaptic(optIdx === currentQ.correctIndex ? 'success' : 'error');
    } else {
      triggerHaptic('selection');
    }
  };

  const resetTest = () => {
    setIndex(0);
    setAnswers({});
    setFlagged({});
    setSecondsLeft(totalSeconds);
    setSubmitted(false);
    setReviewing(false);
  };

  const percent = computePercent(correctCount, exam.questions.length);
  const scaledLabel = formatScaledExamScore(
    exam.category,
    exam.id,
    correctCount,
    exam.questions.length
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[10px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[90dvh] rounded-[32px] p-5 flex flex-col gap-3.5 overflow-hidden bg-white/95 dark:bg-[#141e30]/95 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-wide">
              {exam.title[lang]}
            </span>
            {mode === 'exam' && !submitted ? (
              <span className="inline-flex items-center gap-1 text-[13px] font-bold tabular-nums text-[var(--ink-primary)]">
                <Clock className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                {formatCountdown(secondsLeft)}
              </span>
            ) : (
              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {copy.questionOf} {index + 1} / {exam.questions.length}
              </span>
            )}
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={onClose}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
        </div>

        {/* Results Screen */}
        {submitted && !reviewing ? (
          <div className="flex flex-col items-center text-center gap-4 py-4 overflow-y-auto">
            <span className="h-14 w-14 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center">
              <Check className="w-7 h-7" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <h2 className="font-display text-[22px] font-bold text-[var(--ink-primary)]">
              {copy.resultsTitle}
            </h2>
            <div className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[12px] text-[var(--ink-muted)]">{copy.scaledLabel}</span>
                <span className="font-display text-[28px] font-bold text-[var(--accent-primary)] tabular-nums">
                  {scaledLabel}
                </span>
              </div>
              <div className="h-px bg-[var(--divider-hairline)]" />
              <div className="grid grid-cols-2 gap-2 text-[13px] tabular-nums">
                <div className="flex flex-col">
                  <span className="font-display text-[20px] font-bold text-[var(--ink-primary)]">
                    {correctCount} / {exam.questions.length}
                  </span>
                  <span className="text-[var(--ink-muted)]">{copy.rawLabel}</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-display text-[20px] font-bold text-[var(--ink-primary)]">
                    {percent}%
                  </span>
                  <span className="text-[var(--ink-muted)]">
                    {lang === 'uk' ? 'Точність' : lang === 'ru' ? 'Точность' : 'Accuracy'}
                  </span>
                </div>
              </div>
              <div className="text-[12.5px] font-bold text-amber-500">
                +{25 + correctCount * 2} XP
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <LiquidButton
                variant="primary"
                haptic="light"
                onClick={() => {
                  setIndex(0);
                  setReviewing(true);
                }}
                className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
              >
                {copy.reviewAnswers}
              </LiquidButton>
              <div className="grid grid-cols-2 gap-2">
                <LiquidButton
                  variant="glass"
                  haptic="light"
                  onClick={resetTest}
                  className="h-11 rounded-2xl text-[13.5px] font-semibold"
                >
                  {copy.retryBtn}
                </LiquidButton>
                <LiquidButton
                  variant="glass"
                  haptic="light"
                  onClick={onClose}
                  className="h-11 rounded-2xl text-[13.5px] font-semibold"
                >
                  {copy.backToHub}
                </LiquidButton>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Question navigator pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
              {exam.questions.map((q, qIdx) => {
                const answered = answers[q.id] !== undefined;
                const isFlagged = Boolean(flagged[q.id]);
                const active = qIdx === index;
                const rightInReview =
                  reviewing && answers[q.id] === q.correctIndex;
                const wrongInReview =
                  reviewing && answers[q.id] !== undefined && answers[q.id] !== q.correctIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setIndex(qIdx)}
                    className={`h-8 min-w-8 rounded-xl px-2 text-[12px] font-bold tabular-nums shrink-0 border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-primary)] text-white border-transparent'
                        : rightInReview
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                        : wrongInReview
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40'
                        : isFlagged
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40'
                        : answered
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                        : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-muted)] border-[var(--divider-hairline)]'
                    }`}
                  >
                    {qIdx + 1}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Question Body */}
            <div className="flex flex-col gap-3 overflow-y-auto overscroll-contain flex-1 min-h-0 pr-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                  {partLabel}
                </span>
                {!reviewing && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
                    }}
                    className={`inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer ${
                      flagged[currentQ.id] ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.flagBtn}
                  </button>
                )}
              </div>

              {currentQ.visual && <VisualPoster visual={currentQ.visual} />}

              {currentQ.passage && (
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 text-[13.5px] leading-[1.55] text-[var(--ink-primary)]">
                  {currentQ.passage}
                </div>
              )}

              <p className="font-display text-[16px] font-bold leading-[1.35] text-[var(--ink-primary)]">
                {currentQ.prompt[lang]}
              </p>

              {/* Options */}
              <div className="flex flex-col gap-2">
                {currentQ.options.map((opt, optIdx) => {
                  const isPicked = selected === optIdx;
                  const isCorrect = optIdx === currentQ.correctIndex;
                  const letter = String.fromCharCode(65 + optIdx);

                  let styleClass =
                    'bg-[var(--glass-bg-subtle)] border-[var(--divider-hairline)] text-[var(--ink-primary)]';
                  if (showInstantFeedback) {
                    if (isCorrect) {
                      styleClass =
                        'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                    } else if (isPicked && !isCorrect) {
                      styleClass =
                        'bg-rose-500/15 border-rose-500 text-rose-800 dark:text-rose-200';
                    }
                  } else if (isPicked) {
                    styleClass =
                      'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--ink-primary)]';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={showInstantFeedback}
                      onClick={() => handleSelectOption(optIdx)}
                      className={`w-full min-h-[48px] rounded-2xl border px-3.5 py-2.5 flex items-start gap-2.5 text-left text-[14px] leading-snug font-medium transition-colors cursor-pointer ${styleClass}`}
                    >
                      <span className="h-6 w-6 rounded-lg bg-black/5 dark:bg-white/10 text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {letter}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation */}
              {showInstantFeedback && (
                <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/25 p-3.5 flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-[var(--accent-primary)]">
                    {selected === currentQ.correctIndex ? copy.rightBadge : copy.wrongBadge} ·{' '}
                    {copy.explanationTitle}
                  </span>
                  <p className="text-[13px] leading-[1.45] text-[var(--ink-primary)]">
                    {currentQ.explanation[lang]}
                  </p>
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--divider-hairline)] shrink-0">
              <LiquidButton
                variant="glass"
                haptic="light"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                className="h-11 w-full rounded-2xl text-[14px] font-semibold"
              >
                {copy.prevBtn}
              </LiquidButton>

              {index + 1 < exam.questions.length ? (
                <LiquidButton
                  variant="primary"
                  haptic="light"
                  onClick={() => setIndex((i) => i + 1)}
                  className="h-11 w-full rounded-2xl text-[14px] font-semibold"
                >
                  {copy.nextBtn}
                </LiquidButton>
              ) : reviewing ? (
                <LiquidButton
                  variant="primary"
                  haptic="light"
                  onClick={onClose}
                  className="h-11 w-full rounded-2xl text-[14px] font-semibold"
                >
                  {copy.backToHub}
                </LiquidButton>
              ) : (
                <LiquidButton
                  variant="primary"
                  haptic="medium"
                  onClick={finishExam}
                  className="h-11 w-full rounded-2xl text-[14px] font-semibold"
                >
                  {copy.finishBtn}
                </LiquidButton>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
