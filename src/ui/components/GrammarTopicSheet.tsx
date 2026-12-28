import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GitCompare,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { GrammarTopicRecord } from '../../contracts/ecosystem';
import type {
  LessonChoiceQuestion,
  LessonClozeItem,
  LessonErrorFixItem,
} from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { speakEnglish } from '../../app/speech';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface GrammarTopicSheetProps {
  topic: GrammarTopicRecord | null;
  onClose: () => void;
}

function isClozeItem(
  item: LessonChoiceQuestion | LessonClozeItem | LessonErrorFixItem
): item is LessonClozeItem {
  return 'before' in item && 'answer' in item;
}

function isErrorFixItem(
  item: LessonChoiceQuestion | LessonClozeItem | LessonErrorFixItem
): item is LessonErrorFixItem {
  return 'brokenSentence' in item;
}

export function GrammarTopicSheet({ topic, onClose }: GrammarTopicSheetProps) {
  const { preferences } = useAuth();
  const lang = preferences.uiLanguage;
  const [section, setSection] = useState<'guide' | 'practice' | 'quiz'>('guide');
  const [pickedEx, setPickedEx] = useState<Record<string, number>>({});
  const [pickedQuiz, setPickedQuiz] = useState<Record<string, number>>({});

  if (!topic) return null;

  const t = {
    guide: lang === 'uk' ? 'Теорія' : lang === 'ru' ? 'Теория' : 'Guide',
    practice: lang === 'uk' ? 'Вправи' : lang === 'ru' ? 'Практика' : 'Practice',
    quiz: lang === 'uk' ? 'Тест' : lang === 'ru' ? 'Тест' : 'Quiz',
    formula: lang === 'uk' ? 'Формула' : lang === 'ru' ? 'Формула' : 'Formula',
    forms: lang === 'uk' ? 'Форми (+ / − / ?)' : lang === 'ru' ? 'Формы (+ / − / ?)' : 'Forms (+ / − / ?)',
    examples: lang === 'uk' ? 'Приклади' : lang === 'ru' ? 'Примеры' : 'Examples',
    comparison: lang === 'uk' ? 'Порівняння' : lang === 'ru' ? 'Сравнение' : 'Comparison',
    exceptions: lang === 'uk' ? 'Винятки та нюанси' : lang === 'ru' ? 'Исключения и нюансы' : 'Exceptions & Nuance',
    mistakes: lang === 'uk' ? 'Типові помилки' : lang === 'ru' ? 'Частые ошибки' : 'Common Mistakes',
    wrong: lang === 'uk' ? 'Помилка' : lang === 'ru' ? 'Ошибка' : 'Avoid',
    right: lang === 'uk' ? 'Вірно' : lang === 'ru' ? 'Верно' : 'Better',
    scoreLabel: lang === 'uk' ? 'Результат тесту' : lang === 'ru' ? 'Результат теста' : 'Quiz score',
    slow: '0.7×',
  };

  const quizCorrect = topic.quiz.filter(
    (q) => pickedQuiz[q.id] === q.correctIndex
  ).length;
  const quizAnswered = topic.quiz.filter((q) => pickedQuiz[q.id] !== undefined).length;
  const levelLabel = topic.cefr === 'A0' ? 'Pre-A1' : topic.cefr;

  const resetAndClose = () => {
    setSection('guide');
    setPickedEx({});
    setPickedQuiz({});
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[10px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[92dvh] rounded-[32px] p-5 flex flex-col gap-3.5 overflow-y-auto overscroll-contain bg-white/96 dark:bg-[#131d2f]/96 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent-primary)]">
              {levelLabel} · {topic.category}
            </span>
            <h2 className="font-display text-[19px] leading-snug font-bold text-[var(--ink-primary)]">
              {topic.title[lang]}
            </h2>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={resetAndClose}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} />
          </LiquidButton>
        </div>

        {/* 3-Tab Switcher */}
        <div className="liquid-segment relative grid grid-cols-3 rounded-2xl p-1 bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)]">
          <div
            aria-hidden="true"
            className="liquid-thumb absolute left-1 top-1 bottom-1 w-[calc(33.333%-2.67px)] rounded-xl"
            style={{
              transform: `translateX(${section === 'guide' ? '0%' : section === 'practice' ? '100%' : '200%'})`,
            }}
          />
          {(['guide', 'practice', 'quiz'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSection(key);
                triggerHaptic('selection');
              }}
              className={`relative z-10 h-9 rounded-xl text-[12.5px] font-semibold cursor-pointer ${
                section === key ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {key === 'guide'
                ? t.guide
                : key === 'practice'
                ? `${t.practice} (${topic.exercises.length})`
                : `${t.quiz} (${topic.quiz.length})`}
            </button>
          ))}
        </div>

        {/* TAB 1: FULL 14-FIELD REFERENCE GUIDE */}
        {section === 'guide' && (
          <div className="flex flex-col gap-3">
            {/* Explanation */}
            <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-[var(--accent-primary)]">
                <BookOpen className="w-3.5 h-3.5" />
                {t.guide}
              </span>
              <p className="text-[13.5px] leading-[1.52] text-[var(--ink-secondary)]">
                {topic.explanation[lang]}
              </p>
            </div>

            {/* Formula */}
            <div className="rounded-2xl bg-[var(--accent-soft)]/70 border border-[var(--accent-primary)]/25 p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-[var(--accent-primary)]">
                <Sparkles className="w-3.5 h-3.5" />
                {t.formula}
              </span>
              <code className="font-mono text-[13px] font-bold text-[var(--ink-primary)] break-words">
                {topic.formula}
              </code>
            </div>

            {/* Affirmative / Negative / Question */}
            <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                {t.forms}
              </span>
              <div className="flex items-start gap-2 text-[13px]">
                <span className="h-5 w-5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-[12px] inline-flex items-center justify-center shrink-0">+</span>
                <span className="text-[var(--ink-primary)] leading-snug">{topic.affirmative}</span>
              </div>
              <div className="flex items-start gap-2 text-[13px]">
                <span className="h-5 w-5 rounded-md bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold text-[12px] inline-flex items-center justify-center shrink-0">−</span>
                <span className="text-[var(--ink-primary)] leading-snug">{topic.negative}</span>
              </div>
              <div className="flex items-start gap-2 text-[13px]">
                <span className="h-5 w-5 rounded-md bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold text-[12px] inline-flex items-center justify-center shrink-0">?</span>
                <span className="text-[var(--ink-primary)] leading-snug">{topic.question}</span>
              </div>
            </div>

            {/* Examples with Audio */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase text-[var(--ink-muted)] px-1">
                {t.examples}
              </span>
              {topic.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 flex items-start justify-between gap-2"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                      {ex.en}
                    </span>
                    {lang !== 'en' && (
                      <span className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                        {lang === 'uk' ? ex.uk : ex.ru}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(ex.en, preferences.accent, 0.7)}
                      className="h-7 px-2 rounded-lg bg-[var(--glass-bg)] text-[10.5px] font-bold text-[var(--ink-secondary)] cursor-pointer tabular-nums"
                    >
                      {t.slow}
                    </button>
                    <button
                      type="button"
                      aria-label="Listen"
                      onClick={() => speakEnglish(ex.en, preferences.accent, 0.94)}
                      className="h-8 w-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Comparison */}
            <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/20 p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
                <GitCompare className="w-3.5 h-3.5" />
                {t.comparison}
              </span>
              <p className="text-[12.5px] leading-snug text-[var(--ink-secondary)]">
                {topic.comparison[lang]}
              </p>
            </div>

            {/* Exceptions */}
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t.exceptions}
              </span>
              <p className="text-[12.5px] leading-snug text-[var(--ink-secondary)]">
                {topic.exceptions[lang]}
              </p>
            </div>

            {/* Common Mistakes (✗ vs ✓) */}
            {topic.commonMistakes.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase text-[var(--ink-muted)] px-1">
                  {t.mistakes}
                </span>
                {topic.commonMistakes.map((pair, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[var(--divider-hairline)] bg-[var(--glass-bg-subtle)] p-3 flex flex-col gap-1.5"
                  >
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-2.5 py-1.5 text-[12.5px] flex items-start gap-2">
                      <span className="font-bold text-rose-600 dark:text-rose-300 shrink-0">✗</span>
                      <span className="line-through text-[var(--ink-secondary)] leading-snug">
                        {pair.wrong}
                      </span>
                    </div>
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1.5 text-[12.5px] flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="font-bold text-emerald-600 dark:text-emerald-300 shrink-0">✓</span>
                        <span className="font-semibold text-[var(--ink-primary)] leading-snug">
                          {pair.right}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Listen"
                        onClick={() => speakEnglish(pair.right, preferences.accent, 0.92)}
                        className="h-7 w-7 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 inline-flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11.5px] text-[var(--ink-muted)] px-1 leading-snug">
                      {pair.note[lang]}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <LiquidButton
              variant="primary"
              haptic="light"
              onClick={() => setSection('practice')}
              className="h-11 w-full rounded-2xl text-[13.5px] font-semibold"
            >
              {t.practice} →
            </LiquidButton>
          </div>
        )}

        {/* TAB 2: INTERACTIVE EXERCISES */}
        {section === 'practice' && (
          <div className="flex flex-col gap-3">
            {topic.exercises.map((item, idx) => {
              const key = item.id || `ex-${idx}`;
              const picked = pickedEx[key];
              if (isClozeItem(item)) {
                const answered = picked !== undefined;
                const chosenText = answered ? item.options[picked] : '';
                const isRight = chosenText === item.answer;
                return (
                  <div
                    key={key}
                    className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2.5"
                  >
                    <p className="text-[14px] font-medium text-[var(--ink-primary)] leading-relaxed">
                      {item.before}{' '}
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg font-bold ${
                          !answered
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : isRight
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-200'
                            : 'bg-rose-500/20 text-rose-700 dark:text-rose-200'
                        }`}
                      >
                        {answered ? item.answer : '____'}
                      </span>{' '}
                      {item.after}
                    </p>
                    <p className="text-[11.5px] text-[var(--ink-muted)]">{item.translation[lang]}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {item.options.map((opt, optIdx) => {
                        const optRight = opt === item.answer;
                        let cls = 'bg-white/75 dark:bg-slate-900/60 border-[var(--divider-hairline)] text-[var(--ink-primary)]';
                        if (answered) {
                          if (optRight) cls = 'bg-emerald-500/18 border-emerald-500/50 text-emerald-700 dark:text-emerald-200';
                          else if (picked === optIdx) cls = 'bg-rose-500/18 border-rose-500/50 text-rose-700 dark:text-rose-200';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              if (answered) return;
                              setPickedEx((prev) => ({ ...prev, [key]: optIdx }));
                              triggerHaptic(optRight ? 'success' : 'error');
                            }}
                            className={`min-h-[42px] rounded-xl px-2.5 py-1.5 text-[12.5px] font-semibold border cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                        {item.explanation[lang]}
                      </p>
                    )}
                  </div>
                );
              }

              const promptText = isErrorFixItem(item) ? item.brokenSentence : item.prompt[lang];
              const answered = picked !== undefined;
              return (
                <div
                  key={key}
                  className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2.5"
                >
                  <p
                    className={`text-[13.5px] font-semibold leading-snug ${
                      isErrorFixItem(item) ? 'text-rose-600 dark:text-rose-300' : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {promptText}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {item.options.map((opt, optIdx) => {
                      const optRight = optIdx === item.correctIndex;
                      let cls = 'bg-white/75 dark:bg-slate-900/60 border-[var(--divider-hairline)] text-[var(--ink-primary)]';
                      if (answered) {
                        if (optRight) cls = 'bg-emerald-500/18 border-emerald-500/50 text-emerald-700 dark:text-emerald-200';
                        else if (picked === optIdx) cls = 'bg-rose-500/18 border-rose-500/50 text-rose-700 dark:text-rose-200';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            if (answered) return;
                            setPickedEx((prev) => ({ ...prev, [key]: optIdx }));
                            triggerHaptic(optRight ? 'success' : 'error');
                          }}
                          className={`min-h-[42px] w-full text-left rounded-xl px-3 py-2 text-[12.5px] font-medium border leading-snug cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                      {item.explanation[lang]}
                    </p>
                  )}
                </div>
              );
            })}

            <LiquidButton
              variant="primary"
              haptic="light"
              onClick={() => setSection('quiz')}
              className="h-11 w-full rounded-2xl text-[13.5px] font-semibold"
            >
              {t.quiz} →
            </LiquidButton>
          </div>
        )}

        {/* TAB 3: CONTROL QUIZ */}
        {section === 'quiz' && (
          <div className="flex flex-col gap-3">
            {quizAnswered > 0 && (
              <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/25 px-3.5 py-2.5 flex items-center justify-between text-[13px] font-bold tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)]">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.scoreLabel}
                </span>
                <span className="text-[var(--ink-primary)]">
                  {quizCorrect} / {topic.quiz.length}
                </span>
              </div>
            )}

            {topic.quiz.map((q, idx) => {
              const picked = pickedQuiz[q.id];
              const answered = picked !== undefined;
              return (
                <div
                  key={q.id || idx}
                  className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2.5"
                >
                  <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                    {idx + 1}. {q.prompt[lang]}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {q.options.map((opt, optIdx) => {
                      const optRight = optIdx === q.correctIndex;
                      let cls = 'bg-white/75 dark:bg-slate-900/60 border-[var(--divider-hairline)] text-[var(--ink-primary)]';
                      if (answered) {
                        if (optRight) cls = 'bg-emerald-500/18 border-emerald-500/50 text-emerald-700 dark:text-emerald-200';
                        else if (picked === optIdx) cls = 'bg-rose-500/18 border-rose-500/50 text-rose-700 dark:text-rose-200';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            if (answered) return;
                            setPickedQuiz((prev) => ({ ...prev, [q.id]: optIdx }));
                            triggerHaptic(optRight ? 'success' : 'error');
                          }}
                          className={`min-h-[42px] w-full text-left rounded-xl px-3 py-2 text-[12.5px] font-medium border leading-snug cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                      {q.explanation[lang]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
