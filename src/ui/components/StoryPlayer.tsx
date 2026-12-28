import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkPlus,
  Check,
  Flame,
  Languages,
  Play,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { InteractiveStory } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { useProgress, type ActivityCompletionResult } from '../../app/ProgressContext';
import { speakEnglish, stopSpeaking } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface StoryPlayerProps {
  story: InteractiveStory | null;
  onClose: () => void;
}

export function StoryPlayer({ story, onClose }: StoryPlayerProps) {
  const { preferences } = useAuth();
  const { completeStory } = useProgress();
  const { entries, saveEntry } = useVocabulary();
  const lang = preferences.uiLanguage;

  const [stage, setStage] = useState<'dialogue' | 'quiz' | 'done'>('dialogue');
  const [showTranslation, setShowTranslation] = useState(true);
  const [slowMode, setSlowMode] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [selectedGlossary, setSelectedGlossary] = useState<string | null>(null);
  const [justSavedWord, setJustSavedWord] = useState<string | null>(null);

  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [completionResult, setCompletionResult] = useState<ActivityCompletionResult | null>(null);

  useEffect(() => {
    setStage('dialogue');
    setShowTranslation(true);
    setSlowMode(false);
    setActiveLineIdx(null);
    setAutoPlaying(false);
    setSelectedGlossary(null);
    setQIndex(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setCompletionResult(null);
    return () => stopSpeaking();
  }, [story?.id]);

  if (!story) return null;

  const rate = slowMode ? 0.68 : 0.94;
  const t = {
    dialogue: lang === 'uk' ? 'Діалог' : lang === 'ru' ? 'Диалог' : 'Dialogue',
    quiz: lang === 'uk' ? 'Перевірка' : lang === 'ru' ? 'Проверка' : 'Check',
    playAll: lang === 'uk' ? 'Слухати все' : lang === 'ru' ? 'Слушать всё' : 'Play all',
    stop: lang === 'uk' ? 'Стоп' : lang === 'ru' ? 'Стоп' : 'Stop',
    slow: lang === 'uk' ? '0.7×' : lang === 'ru' ? '0.7×' : '0.7×',
    translate: lang === 'uk' ? 'Переклад' : lang === 'ru' ? 'Перевод' : 'Translate',
    glossary: lang === 'uk' ? 'Слова зі сцени (натисніть)' : lang === 'ru' ? 'Слова из сцены (нажмите)' : 'Key words (tap to hear)',
    toQuiz: lang === 'uk' ? 'Перейти до питань' : lang === 'ru' ? 'Перейти к вопросам' : 'Check comprehension',
    next: lang === 'uk' ? 'Далі' : lang === 'ru' ? 'Далее' : 'Next',
    finish: lang === 'uk' ? 'Завершити' : lang === 'ru' ? 'Завершить' : 'Finish',
    doneTitle: lang === 'uk' ? 'Історію пройдено!' : lang === 'ru' ? 'История пройдена!' : 'Story complete!',
    streakLive: lang === 'uk' ? 'Серію оновлено!' : lang === 'ru' ? 'Серия продлена!' : 'Streak extended!',
    streakActive: lang === 'uk' ? 'Вогник активний' : lang === 'ru' ? 'Огонёк активен' : 'Streak active',
    days: lang === 'uk' ? 'дн.' : lang === 'ru' ? 'дн.' : 'days',
    closeBtn: lang === 'uk' ? 'Готово' : lang === 'ru' ? 'Готово' : 'Done',
    saveWord: lang === 'uk' ? 'В словник' : lang === 'ru' ? 'В словарь' : 'Save',
    savedWord: lang === 'uk' ? 'В словнику' : lang === 'ru' ? 'В словаре' : 'Saved',
  };

  const savedSet = new Set(entries.map((e) => e.english.trim().toLowerCase()));
  const activeGlossaryItem = selectedGlossary
    ? story.glossary.find((g) => g.word === selectedGlossary) ?? null
    : null;
  const activeWordSaved = activeGlossaryItem
    ? savedSet.has(activeGlossaryItem.word.trim().toLowerCase()) || justSavedWord === activeGlossaryItem.word
    : false;

  const handleSaveGlossaryWord = () => {
    if (!activeGlossaryItem || activeWordSaved) return;
    saveEntry({
      english: activeGlossaryItem.word,
      translationRu: activeGlossaryItem.ru,
      translationUk: activeGlossaryItem.uk,
      ipa: '',
      kind: activeGlossaryItem.word.includes(' ') ? 'collocation' : 'word',
      pos: 'phrase',
      cefr: story.level,
      exampleEn:
        story.lines.find((l) =>
          l.textEn.toLowerCase().includes(activeGlossaryItem.word.toLowerCase())
        )?.textEn ?? '',
      status: 'new',
      source: 'user',
    });
    setJustSavedWord(activeGlossaryItem.word);
    triggerHaptic('success');
  };

  const playSequence = (fromIdx: number) => {
    if (fromIdx >= story.lines.length) {
      setAutoPlaying(false);
      setActiveLineIdx(null);
      return;
    }
    setAutoPlaying(true);
    setActiveLineIdx(fromIdx);
    const line = story.lines[fromIdx];
    const started = speakEnglish(line.textEn, preferences.accent, rate, () => {
      playSequence(fromIdx + 1);
    });
    if (!started) {
      setAutoPlaying(false);
    }
  };

  const handleToggleAutoPlay = () => {
    if (autoPlaying) {
      stopSpeaking();
      setAutoPlaying(false);
      setActiveLineIdx(null);
      return;
    }
    playSequence(0);
  };

  const currentQ = story.questions[qIndex];

  const handlePickOption = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const right = idx === currentQ.correctIndex;
    if (right) setCorrectCount((c) => c + 1);
    triggerHaptic(right ? 'success' : 'error');
  };

  const handleNextQuiz = () => {
    if (qIndex + 1 < story.questions.length) {
      setQIndex((q) => q + 1);
      setSelectedOpt(null);
      return;
    }
    const res = completeStory(story.id, correctCount, story.questions.length, story.estimatedMinutes);
    setCompletionResult(res);
    setStage('done');
    triggerHaptic('success');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[10px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[90dvh] rounded-[32px] p-5 flex flex-col gap-3.5 overflow-y-auto overscroll-contain bg-white/95 dark:bg-[#141e30]/95 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-wide">
              {story.level} · {story.sceneBadge[lang]}
            </span>
            <h2 className="font-display text-[19px] font-bold text-[var(--ink-primary)] truncate">
              {story.title[lang]}
            </h2>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
        </div>

        {stage === 'dialogue' && (
          <>
            {/* Audio controls bar */}
            <div className="flex items-center gap-1.5">
              <LiquidButton
                variant={autoPlaying ? 'glass' : 'primary'}
                haptic="medium"
                onClick={handleToggleAutoPlay}
                className="h-10 rounded-xl px-3.5 text-[12.5px] font-semibold flex-1"
              >
                {autoPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.stop}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.playAll}</span>
                  </>
                )}
              </LiquidButton>

              <LiquidButton
                variant={slowMode ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setSlowMode((s) => !s)}
                className="h-10 rounded-xl px-3 text-[12px] font-bold tabular-nums"
              >
                {t.slow}
              </LiquidButton>

              <LiquidButton
                variant={showTranslation ? 'primary' : 'glass'}
                haptic="selection"
                aria-label={t.translate}
                onClick={() => setShowTranslation((v) => !v)}
                className="h-10 w-10 rounded-xl p-0 shrink-0"
              >
                <Languages className="w-4 h-4" aria-hidden="true" />
              </LiquidButton>
            </div>

            {/* Dialogue bubbles */}
            <div className={`rounded-3xl bg-gradient-to-br ${story.accentGradient} border border-[var(--glass-border)] p-3.5 flex flex-col gap-2.5`}>
              {story.lines.map((line, idx) => {
                const isActive = activeLineIdx === idx;
                const isB = line.role === 'b';
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setAutoPlaying(false);
                      setActiveLineIdx(idx);
                      speakEnglish(line.textEn, preferences.accent, rate, () =>
                        setActiveLineIdx(null)
                      );
                    }}
                    className={`w-[92%] ${isB ? 'self-end' : 'self-start'} text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-md scale-[1.01]'
                        : 'bg-white/85 dark:bg-slate-900/75 text-[var(--ink-primary)] border-[var(--glass-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wide ${
                          isActive ? 'text-white/85' : 'text-[var(--accent-primary)]'
                        }`}
                      >
                        {line.speaker}
                      </span>
                      <Volume2 className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[var(--ink-muted)]'}`} />
                    </div>
                    <p className="text-[14px] leading-snug font-medium">{line.textEn}</p>
                    {showTranslation && (
                      <p
                        className={`text-[12px] leading-snug mt-1 ${
                          isActive ? 'text-white/85' : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {lang === 'uk' ? line.textUk : lang === 'ru' ? line.textRu : ''}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* EWA-style interactive glossary with 1-tap dictionary save */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                {t.glossary}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {story.glossary.map((g) => {
                  const selected = selectedGlossary === g.word;
                  const alreadyInDict = savedSet.has(g.word.trim().toLowerCase());
                  return (
                    <button
                      key={g.word}
                      type="button"
                      onClick={() => {
                        setSelectedGlossary(g.word);
                        speakEnglish(g.word, preferences.accent, rate);
                      }}
                      className={`rounded-xl px-3 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                          : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]'
                      }`}
                    >
                      <span>{g.word}</span>
                      {alreadyInDict && <Check className="w-3 h-3 text-emerald-500" />}
                    </button>
                  );
                })}
              </div>
              {activeGlossaryItem && (
                <div className="rounded-2xl bg-[var(--accent-soft)]/80 border border-[var(--accent-primary)]/20 px-3 py-2 flex items-center justify-between gap-2 mt-0.5">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[13px] font-bold text-[var(--ink-primary)] truncate">
                      {activeGlossaryItem.word}
                    </span>
                    <span className="text-[12px] text-[var(--ink-secondary)] truncate">
                      {lang === 'uk' ? activeGlossaryItem.uk : activeGlossaryItem.ru}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveGlossaryWord}
                    disabled={activeWordSaved}
                    className={`h-8 rounded-xl px-2.5 text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                      activeWordSaved
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-[var(--accent-primary)] text-white'
                    }`}
                  >
                    {activeWordSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.savedWord}</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>{t.saveWord}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={() => {
                stopSpeaking();
                setAutoPlaying(false);
                setStage('quiz');
              }}
              className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
            >
              {t.toQuiz}
            </LiquidButton>
          </>
        )}

        {stage === 'quiz' && currentQ && (
          <div className="flex flex-col gap-3">
            <span className="text-[12px] font-semibold text-[var(--ink-muted)] tabular-nums">
              {t.quiz} {qIndex + 1} / {story.questions.length}
            </span>
            <p className="font-display text-[17px] font-bold text-[var(--ink-primary)] leading-snug">
              {currentQ.prompt[lang]}
            </p>
            <div className="flex flex-col gap-2">
              {currentQ.options.map((opt, idx) => {
                const picked = selectedOpt === idx;
                const isRight = idx === currentQ.correctIndex;
                let cls =
                  'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (selectedOpt !== null) {
                  if (isRight) {
                    cls =
                      'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  } else if (picked) {
                    cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePickOption(idx)}
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-left text-[14px] font-medium border cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedOpt !== null && (
              <>
                <div className="rounded-2xl bg-[var(--accent-soft)] p-3 text-[12.5px] leading-snug text-[var(--ink-primary)]">
                  {currentQ.explanation[lang]}
                </div>
                <LiquidButton
                  variant="primary"
                  haptic="light"
                  onClick={handleNextQuiz}
                  className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
                >
                  {qIndex + 1 < story.questions.length ? t.next : t.finish}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {stage === 'done' && (
          <div className="flex flex-col items-center text-center gap-4 py-5">
            <div className="relative h-20 w-20 rounded-full bg-gradient-to-br from-amber-400/25 to-orange-500/25 border border-amber-400/40 flex items-center justify-center animate-bounce">
              <Flame className="w-10 h-10 text-amber-500 fill-amber-500/30" strokeWidth={2} />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[22px] font-bold text-[var(--ink-primary)]">
                {t.doneTitle}
              </h3>
              <p className="text-[13.5px] font-semibold text-amber-500">
                {completionResult?.streakExtendedToday ? t.streakLive : t.streakActive} ·{' '}
                {completionResult?.newStreakDays ?? 1} {t.days}
              </p>
            </div>
            <div className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-4 grid grid-cols-2 gap-3 tabular-nums">
              <div className="flex flex-col">
                <span className="font-display text-[22px] font-bold text-[var(--accent-primary)]">
                  +{completionResult?.xpEarned ?? 20} XP
                </span>
                <span className="text-[11.5px] text-[var(--ink-muted)]">XP</span>
              </div>
              <div className="flex flex-col">
                <span className="font-display text-[22px] font-bold text-[var(--ink-primary)]">
                  {correctCount} / {story.questions.length}
                </span>
                <span className="text-[11.5px] text-[var(--ink-muted)]">
                  <Check className="inline w-3.5 h-3.5 text-emerald-500 mr-0.5" />
                  {t.quiz}
                </span>
              </div>
            </div>
            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={onClose}
              className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
            >
              {t.closeBtn}
            </LiquidButton>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
