import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Check,
  Flame,
  Headphones,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type { EcosystemLessonArchetype, FullLessonRecord, LexiconEntryRecord } from '../../contracts/ecosystem';
import type { CurriculumLevel, CurriculumUnit, UnitArchetype, VocabEntry } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { useProgress, type ActivityCompletionResult } from '../../app/ProgressContext';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  startListeningOnce,
  stopSpeaking,
} from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import { UNIT_PEDAGOGY } from '../../data/lesson-content';
import { triggerHaptic } from '../../utils/haptics';
import {
  buildAdaptiveReviewSteps,
  buildLessonSteps,
  MASTERY_THRESHOLD_PERCENT,
  requeueMissedStep,
  type LessonStep,
} from '../../utils/lesson-engine';
import {
  checkSentenceAnswer,
  normalizeTextForMatch,
  scorePronunciation,
} from '../../utils/lesson-helpers';
import { FEATURE_COPY } from '../i18n/feature-copy';
import { LiquidButton } from './LiquidButton';

interface LessonRunnerProps {
  unit: CurriculumUnit | null;
  fullLesson?: FullLessonRecord | null;
  reviewWords?: VocabEntry[];
  reviewLevel?: CurriculumLevel;
  onClose: () => void;
  onOpenLessonId?: (lessonId: string) => void;
}

const ARCHETYPE_LABELS: Record<EcosystemLessonArchetype, { ru: string; uk: string; en: string }> = {
  grammar: { ru: 'Грамматика', uk: 'Граматика', en: 'Grammar' },
  listening: { ru: 'Аудирование', uk: 'Аудіювання', en: 'Listening' },
  reading: { ru: 'Чтение', uk: 'Читання', en: 'Reading' },
  speaking: { ru: 'Говорение', uk: 'Говоріння', en: 'Speaking' },
  vocabulary: { ru: 'Лексика', uk: 'Лексика', en: 'Vocabulary' },
  practice: { ru: 'Практика', uk: 'Практика', en: 'Practice' },
  review: { ru: 'Повторение', uk: 'Повторення', en: 'Review' },
  test: { ru: 'Тест', uk: 'Тест', en: 'Test' },
};

function mapToEngineArchetype(arch: EcosystemLessonArchetype): UnitArchetype {
  if (arch === 'listening' || arch === 'reading' || arch === 'speaking' || arch === 'grammar') {
    return arch;
  }
  if (arch === 'vocabulary') return 'listening';
  if (arch === 'practice') return 'speaking';
  if (arch === 'review') return 'reading';
  return 'grammar';
}

function lexiconToVocabEntry(item: LexiconEntryRecord): VocabEntry {
  return {
    id: item.id,
    english: item.english,
    translationRu: item.translationRu,
    translationUk: item.translationUk,
    ipa: item.ipa,
    kind: item.kind,
    pos: item.pos,
    cefr: item.cefr,
    exampleEn: item.exampleEn,
    exampleRu: item.exampleRu,
    exampleUk: item.exampleUk,
    status: 'new',
    source: 'seed',
    createdAt: new Date(0).toISOString(),
  };
}

function adaptFullLessonToUnit(lesson: FullLessonRecord): CurriculumUnit {
  return {
    id: lesson.id,
    level: lesson.levelCode,
    order: lesson.lessonNumber,
    archetype: mapToEngineArchetype(lesson.archetype),
    title: lesson.title,
    summary: lesson.summary,
    grammarTitle: lesson.grammarTitle,
    grammarRule: lesson.grammarRule,
    grammarExamples: lesson.grammarExamples,
    vocabIds: lesson.vocabIds,
    focusTags: [
      lesson.archetype === 'vocabulary'
        ? 'vocabulary'
        : lesson.archetype === 'test'
        ? 'exams'
        : lesson.archetype === 'practice' || lesson.archetype === 'review'
        ? 'grammar'
        : lesson.archetype,
    ],
    estimatedMinutes: lesson.estimatedMinutes,
  };
}

export function LessonRunner({
  unit,
  fullLesson,
  reviewWords,
  reviewLevel,
  onClose,
  onOpenLessonId,
}: LessonRunnerProps) {
  const { preferences } = useAuth();
  const { entries, updateStatus, saveEntry } = useVocabulary();
  const { logReview, completeUnit } = useProgress();
  const lang = preferences.uiLanguage;
  const copy = FEATURE_COPY[lang].study;

  const effectiveUnit = useMemo(
    () => (fullLesson ? adaptFullLessonToUnit(fullLesson) : unit),
    [fullLesson, unit]
  );

  const isOpen = Boolean(effectiveUnit || (reviewWords && reviewWords.length > 0));
  const sessionKey = fullLesson
    ? `db:${fullLesson.id}:${fullLesson.status}`
    : unit
    ? `unit:${unit.id}`
    : reviewWords?.length
    ? `review:${reviewWords.length}:${reviewLevel ?? 'all'}`
    : 'closed';

  const [queue, setQueue] = useState<LessonStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [done, setDone] = useState(false);

  // Per-step transient states (reset cleanly on step advance)
  const [flipped, setFlipped] = useState(false);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [tappedWord, setTappedWord] = useState<string | null>(null);
  const [builtTiles, setBuiltTiles] = useState<number[]>([]);
  const [buildChecked, setBuildChecked] = useState<boolean | null>(null);
  const [listeningMic, setListeningMic] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [speakScore, setSpeakScore] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [typeChecked, setTypeChecked] = useState<boolean | null>(null);
  const stopMicRef = useRef<(() => void) | null>(null);

  // Honest first-try scoring + mistake re-queue counter
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [firstTryTotal, setFirstTryTotal] = useState(0);
  const [mistakesQueued, setMistakesQueued] = useState(0);
  const [completionResult, setCompletionResult] = useState<ActivityCompletionResult | null>(null);

  const resetStepControls = () => {
    setFlipped(false);
    setPickedOption(null);
    setTappedWord(null);
    setBuiltTiles([]);
    setBuildChecked(null);
    setListeningMic(false);
    setSpokenTranscript('');
    setSpeakScore(null);
    setTypedAnswer('');
    setTypeChecked(null);
  };

  useEffect(() => {
    if (!isOpen) {
      setQueue([]);
      return;
    }

    const resolveUnitSteps = (): LessonStep[] => {
      if (!effectiveUnit) return [];
      const byId = new Map(entries.map((e) => [e.id, e]));
      const dbVocab = fullLesson ? fullLesson.vocabItems.map(lexiconToVocabEntry) : [];
      const dbVocabById = new Map(dbVocab.map((v) => [v.id, v]));
      const words = effectiveUnit.vocabIds
        .map((id) => byId.get(id) ?? dbVocabById.get(id))
        .filter((e): e is VocabEntry => Boolean(e));
      const pool = dbVocab.length > 0 ? [...entries, ...dbVocab] : entries;
      const pedagogy = fullLesson?.pedagogy ?? UNIT_PEDAGOGY[effectiveUnit.id];
      if (pedagogy) {
        return buildLessonSteps(effectiveUnit, words, pool, pedagogy);
      }
      return buildAdaptiveReviewSteps(
        words.length > 0 ? words : entries,
        effectiveUnit.level
      );
    };

    let initialSteps: LessonStep[] = [];
    if (effectiveUnit) {
      initialSteps = resolveUnitSteps();
    } else if (reviewWords && reviewWords.length > 0) {
      initialSteps = buildAdaptiveReviewSteps(reviewWords, reviewLevel);
    }

    setQueue(initialSteps);
    setStepIndex(0);
    setDone(false);
    setFirstTryCorrect(0);
    setFirstTryTotal(0);
    setMistakesQueued(0);
    setCompletionResult(null);
    resetStepControls();

    return () => {
      stopSpeaking();
      stopMicRef.current?.();
    };
  }, [isOpen, sessionKey]);

  const lookupMap = useMemo(() => {
    const map = new Map<string, VocabEntry>();
    entries.forEach((e) => {
      const key = e.english.trim().toLowerCase();
      if (!key.includes(' ')) map.set(key, e);
    });
    return map;
  }, [entries]);

  if (!isOpen || queue.length === 0) return null;

  const currentStep = queue[stepIndex];
  const progressPct = done
    ? 100
    : Math.min(98, Math.round(((stepIndex + 0.35) / Math.max(1, queue.length)) * 100));

  const getTranslation = (w: VocabEntry) =>
    lang === 'uk' ? w.translationUk : lang === 'ru' ? w.translationRu : w.english;

  const t = {
    next: lang === 'uk' ? 'Далі' : lang === 'ru' ? 'Далее' : 'Continue',
    finish: lang === 'uk' ? 'Завершити урок' : lang === 'ru' ? 'Завершить урок' : 'Finish lesson',
    check: lang === 'uk' ? 'Перевірити' : lang === 'ru' ? 'Проверить' : 'Check',
    clear: lang === 'uk' ? 'Очистити' : lang === 'ru' ? 'Очистить' : 'Clear',
    slow: '0.7×',
    listen: lang === 'uk' ? 'Слухати' : lang === 'ru' ? 'Слушать' : 'Listen',
    retryBadge: lang === 'uk' ? 'Повтор помилки' : lang === 'ru' ? 'Повтор ошибки' : 'Retry mistake',
    queuedLater:
      lang === 'uk'
        ? 'Повернемося до цього питання наприкінці'
        : lang === 'ru'
        ? 'Повторим этот вопрос в конце урока'
        : 'We will revisit this at the end',
    wrongLabel: lang === 'uk' ? 'Неправильно' : lang === 'ru' ? 'Частая ошибка' : 'Avoid',
    rightLabel: lang === 'uk' ? 'Правильно' : lang === 'ru' ? 'Правильно' : 'Better',
    grammarTitle: lang === 'uk' ? 'Перевірка правила' : lang === 'ru' ? 'Проверка правила' : 'Grammar check',
    clozeTitle: lang === 'uk' ? 'Заповніть пропуск' : lang === 'ru' ? 'Заполните пропуск' : 'Fill the gap',
    errorTitle: lang === 'uk' ? 'Знайдіть і виправте помилку' : lang === 'ru' ? 'Найдите и исправьте ошибку' : 'Spot & fix the error',
    upgradeTitle: lang === 'uk' ? 'Апгрейд стилю' : lang === 'ru' ? 'Апгрейд стиля' : 'Register upgrade',
    plainLabel: lang === 'uk' ? 'Базова фраза' : lang === 'ru' ? 'Базовая фраза' : 'Plain phrasing',
    listenTitle: lang === 'uk' ? 'Аудіювання (тільки ваш CEFR)' : lang === 'ru' ? 'Аудирование (строгий CEFR)' : 'Listening (same-CEFR)',
    listenPrompt:
      lang === 'uk'
        ? 'Послухайте слово й оберіть правильний переклад'
        : lang === 'ru'
        ? 'Послушайте слово и выберите верный перевод'
        : 'Listen closely and choose the right meaning',
    readTitle: lang === 'uk' ? 'Читання з контекстом' : lang === 'ru' ? 'Чтение с контекстом' : 'Context reading',
    tapHint:
      lang === 'uk'
        ? 'Торкніться слова в тексті для перекладу й збереження'
        : lang === 'ru'
        ? 'Нажмите на слово в тексте для перевода и сохранения'
        : 'Tap any word to translate or save it',
    buildTitle: lang === 'uk' ? 'Складіть фразу' : lang === 'ru' ? 'Соберите фразу' : 'Build the sentence',
    speakTitle: lang === 'uk' ? 'Вимова та письмо' : lang === 'ru' ? 'Говорение и письмо' : 'Speak & Write',
    speakBtn: lang === 'uk' ? 'Сказати вголос' : lang === 'ru' ? 'Сказать вслух' : 'Speak aloud',
    listeningNow: lang === 'uk' ? 'Слухаю...' : lang === 'ru' ? 'Слушаю...' : 'Listening...',
    writeLabel: lang === 'uk' ? 'Або введіть точну відповідь:' : lang === 'ru' ? 'Или введите точный ответ:' : 'Type the exact target:',
    masteredBadge:
      lang === 'uk'
        ? `Засвоєно ★ (≥${MASTERY_THRESHOLD_PERCENT}%)`
        : lang === 'ru'
        ? `Освоено ★ (≥${MASTERY_THRESHOLD_PERCENT}%)`
        : `Mastered ★ (≥${MASTERY_THRESHOLD_PERCENT}%)`,
    improveBadge:
      lang === 'uk'
        ? `Спробуйте досягти ${MASTERY_THRESHOLD_PERCENT}% для ★`
        : lang === 'ru'
        ? `Доведите точность до ${MASTERY_THRESHOLD_PERCENT}% для ★`
        : `Reach ${MASTERY_THRESHOLD_PERCENT}% to earn ★`,
    streakLive: lang === 'uk' ? 'Серію продовжено!' : lang === 'ru' ? 'Серия продлена!' : 'Streak extended!',
    streakActive: lang === 'uk' ? 'Вогник активний' : lang === 'ru' ? 'Огонёк активен' : 'Streak active',
    days: lang === 'uk' ? 'дн.' : lang === 'ru' ? 'дн.' : 'days',
    accuracy: lang === 'uk' ? 'Точність' : lang === 'ru' ? 'Точность' : 'Accuracy',
    mistakesReviewed:
      lang === 'uk' ? 'Опрацьовано помилок:' : lang === 'ru' ? 'Отработано ошибок:' : 'Mistakes revisited:',
    notSavedYet: lang === 'uk' ? 'Ще не в словнику' : lang === 'ru' ? 'Ещё не в словаре' : 'Not saved yet',
    showAnswer: lang === 'uk' ? 'Показати переклад' : lang === 'ru' ? 'Показать перевод' : 'Show answer',
    unitWord: lang === 'en' ? 'Unit' : 'Урок',
    requeuedChip: (n: number) =>
      lang === 'uk' ? `На повтор: ${n}` : lang === 'ru' ? `На повтор: ${n}` : `Queued: ${n}`,
    againBtn: lang === 'uk' ? 'Пройти ще раз' : lang === 'ru' ? 'Пройти снова' : 'Practice again',
    nextLessonBtn: lang === 'uk' ? 'Наступний урок' : lang === 'ru' ? 'Следующий урок' : 'Next lesson',
  };

  const recordOutcome = (ok: boolean, step: LessonStep, minutesDelta = 0.4) => {
    logReview(ok, minutesDelta);
    if (!step.retry) {
      setFirstTryTotal((n) => n + 1);
      if (ok) setFirstTryCorrect((n) => n + 1);
    }
    if (!ok && !step.retry) {
      setQueue((prev) => {
        const next = requeueMissedStep(prev, stepIndex, step);
        if (next.length > prev.length) {
          setMistakesQueued((m) => m + 1);
        }
        return next;
      });
    }
    triggerHaptic(ok ? 'success' : 'error');
  };

  const finishSession = () => {
    stopSpeaking();
    stopMicRef.current?.();
    const total = Math.max(1, firstTryTotal);
    const correct = Math.min(total, firstTryCorrect);
    if (effectiveUnit) {
      const res = completeUnit(
        effectiveUnit.id,
        correct,
        total,
        effectiveUnit.estimatedMinutes
      );
      setCompletionResult(res);
    } else {
      setCompletionResult({
        xpEarned: 15 + correct * 3,
        newStreakDays: 1,
        streakExtendedToday: true,
      });
    }
    setDone(true);
    triggerHaptic('success');
  };

  const advance = () => {
    stopSpeaking();
    stopMicRef.current?.();
    if (stepIndex + 1 < queue.length) {
      setStepIndex((i) => i + 1);
      resetStepControls();
    } else {
      finishSession();
    }
  };

  const restartUnit = () => {
    if (!effectiveUnit) {
      onClose();
      return;
    }
    const byId = new Map(entries.map((e) => [e.id, e]));
    const dbVocab = fullLesson ? fullLesson.vocabItems.map(lexiconToVocabEntry) : [];
    const dbVocabById = new Map(dbVocab.map((v) => [v.id, v]));
    const words = effectiveUnit.vocabIds
      .map((id) => byId.get(id) ?? dbVocabById.get(id))
      .filter((e): e is VocabEntry => Boolean(e));
    const pool = dbVocab.length > 0 ? [...entries, ...dbVocab] : entries;
    const pedagogy = fullLesson?.pedagogy ?? UNIT_PEDAGOGY[effectiveUnit.id];
    const nextSteps = pedagogy
      ? buildLessonSteps(effectiveUnit, words, pool, pedagogy)
      : buildAdaptiveReviewSteps(words, effectiveUnit.level);
    setQueue(nextSteps);
    setStepIndex(0);
    setDone(false);
    setFirstTryCorrect(0);
    setFirstTryTotal(0);
    setMistakesQueued(0);
    setCompletionResult(null);
    resetStepControls();
  };

  const handleCardRate = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (currentStep.kind !== 'flashcard') return;
    const isOk = rating === 'good' || rating === 'easy';
    updateStatus(
      currentStep.word.id,
      rating === 'easy' ? 'mastered' : rating === 'good' ? 'review' : 'learning'
    );
    logReview(isOk, 0.3);
    triggerHaptic(isOk ? 'success' : 'light');
    advance();
  };

  const handleSingleChoicePick = (idx: number, isRight: boolean) => {
    if (pickedOption !== null) return;
    setPickedOption(idx);
    recordOutcome(isRight, currentStep, 0.4);
  };

  const handleCheckBuild = () => {
    if (currentStep.kind !== 'build_sentence' || buildChecked !== null) return;
    const selectedWords = builtTiles.map((i) => currentStep.tiles[i]);
    const ok = checkSentenceAnswer(selectedWords, currentStep.sentence);
    setBuildChecked(ok);
    recordOutcome(ok, currentStep, 0.5);
  };

  const handleStartMic = (targetSentence: string) => {
    if (listeningMic) {
      stopMicRef.current?.();
      setListeningMic(false);
      return;
    }
    setListeningMic(true);
    setSpokenTranscript('');
    setSpeakScore(null);
    stopMicRef.current = startListeningOnce(preferences.accent, {
      onResult: (transcript) => {
        setSpokenTranscript(transcript);
        const score = scorePronunciation(transcript, targetSentence);
        setSpeakScore(score);
        const ok = score >= 65;
        recordOutcome(ok, currentStep, 0.5);
      },
      onError: () => setListeningMic(false),
      onEnd: () => setListeningMic(false),
    });
  };

  const handleCheckTyping = (expected: string) => {
    if (!typedAnswer.trim()) return;
    const ok = normalizeTextForMatch(typedAnswer) === normalizeTextForMatch(expected);
    setTypeChecked(ok);
    logReview(ok, 0.4);
    if (!currentStep.retry && typeChecked === null) {
      setFirstTryTotal((n) => n + 1);
      if (ok) setFirstTryCorrect((n) => n + 1);
    }
    triggerHaptic(ok ? 'success' : 'error');
  };

  const accuracyPct =
    firstTryTotal > 0 ? Math.round((firstTryCorrect / firstTryTotal) * 100) : 100;
  const masteredNow = accuracyPct >= MASTERY_THRESHOLD_PERCENT;

  const archetypeLabel = fullLesson
    ? ARCHETYPE_LABELS[fullLesson.archetype][lang]
    : effectiveUnit?.archetype
    ? ARCHETYPE_LABELS[effectiveUnit.archetype][lang]
    : null;
  const displayLevelLabel = effectiveUnit?.level === 'A0' ? 'Pre-A1' : effectiveUnit?.level;
  const tappedEntry = tappedWord ? lookupMap.get(tappedWord.toLowerCase()) : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[10px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[92dvh] rounded-[32px] p-5 flex flex-col gap-3.5 overflow-y-auto overscroll-contain bg-white/96 dark:bg-[#131d2f]/96 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        {/* Header + Progress */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-wide tabular-nums">
                  {effectiveUnit
                    ? `${displayLevelLabel} · ${t.unitWord} ${fullLesson ? fullLesson.globalOrder : effectiveUnit.order}${archetypeLabel ? ` · ${archetypeLabel}` : ''}`
                    : copy.dailyReviewTitle}
                </span>
                {!done && currentStep.retry && (
                  <span className="rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-bold">
                    {t.retryBadge}
                  </span>
                )}
              </div>
              <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)] truncate">
                {effectiveUnit ? effectiveUnit.title[lang] : copy.dailyReviewTitle}
              </h2>
            </div>

            <LiquidButton
              variant="glass"
              haptic="light"
              aria-label="Close"
              onClick={() => {
                stopSpeaking();
                stopMicRef.current?.();
                onClose();
              }}
              className="h-10 w-10 rounded-full p-0 shrink-0"
            >
              <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
            </LiquidButton>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-[var(--glass-bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-indigo-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums shrink-0">
              {done ? `${queue.length}/${queue.length}` : `${stepIndex + 1}/${queue.length}`}
            </span>
          </div>

          {!done && mistakesQueued > 0 && (
            <span className="self-start inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
              <RotateCcw className="w-3 h-3" />
              {t.requeuedChip(mistakesQueued)}
            </span>
          )}
        </div>

        {/* 1. CONCEPT + CONTRASTS */}
        {!done && currentStep.kind === 'concept' && (
          <div className="flex flex-col gap-3">
            <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-4 flex flex-col gap-2">
              <h3 className="font-display text-[16px] font-bold text-[var(--ink-primary)]">
                {currentStep.unit.grammarTitle[lang]}
              </h3>
              <p className="text-[13.5px] leading-[1.52] text-[var(--ink-secondary)]">
                {currentStep.unit.grammarRule[lang]}
              </p>
            </div>

            {currentStep.contrasts.length > 0 && (
              <div className="flex flex-col gap-2">
                {currentStep.contrasts.map((pair, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[var(--divider-hairline)] bg-[var(--glass-bg-subtle)] p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 px-2.5 py-1.5 text-[12.5px]">
                      <span className="font-bold text-rose-600 dark:text-rose-300 shrink-0">✗</span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-bold uppercase text-rose-600/80 dark:text-rose-300/80">
                          {t.wrongLabel}
                        </span>
                        <span className="line-through text-[var(--ink-secondary)] leading-snug">
                          {pair.wrong}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1.5 text-[12.5px]">
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="font-bold text-emerald-600 dark:text-emerald-300 shrink-0">✓</span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[10px] font-bold uppercase text-emerald-600/90 dark:text-emerald-300/90">
                            {t.rightLabel}
                          </span>
                          <span className="font-semibold text-[var(--ink-primary)] leading-snug">
                            {pair.right}
                          </span>
                        </div>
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

            <div className="flex flex-col gap-1.5">
              {currentStep.unit.grammarExamples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-[13px] font-medium text-[var(--ink-primary)] leading-snug">
                    {ex}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(ex, preferences.accent, 0.68)}
                      className="h-7 px-2 rounded-lg text-[10.5px] font-bold bg-[var(--glass-bg)] text-[var(--ink-secondary)] cursor-pointer tabular-nums"
                    >
                      {t.slow}
                    </button>
                    <button
                      type="button"
                      aria-label="Listen"
                      onClick={() => speakEnglish(ex, preferences.accent, 0.94)}
                      className="h-8 w-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={advance}
              className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
            >
              {t.next}
            </LiquidButton>
          </div>
        )}

        {/* 2. FLASHCARD */}
        {!done && currentStep.kind === 'flashcard' && (
          <div className="flex flex-col gap-3">
            <span className="text-[11.5px] font-semibold text-[var(--ink-muted)] text-center tabular-nums">
              {currentStep.word.cefr} · {currentStep.index + 1} / {currentStep.total}
            </span>
            <button
              type="button"
              onClick={() => {
                setFlipped((f) => !f);
                triggerHaptic('selection');
              }}
              className="min-h-[175px] w-full rounded-[28px] bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-transform active:scale-[0.985]"
            >
              <span className="font-display text-[26px] font-bold text-[var(--ink-primary)]">
                {currentStep.word.english}
              </span>
              <span className="font-mono text-[13px] text-[var(--ink-muted)]">
                {currentStep.word.ipa}
              </span>
              {flipped ? (
                <>
                  <span className="text-[17px] font-bold text-[var(--accent-primary)] mt-1">
                    {lang === 'uk'
                      ? currentStep.word.translationUk
                      : lang === 'ru'
                      ? currentStep.word.translationRu
                      : currentStep.word.pos}
                  </span>
                  <span className="text-[12.5px] text-[var(--ink-secondary)] leading-snug">
                    {currentStep.word.exampleEn}
                  </span>
                </>
              ) : (
                <span className="text-[12.5px] text-[var(--ink-muted)] mt-2">{copy.flipHint}</span>
              )}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <LiquidButton
                variant="glass"
                haptic="light"
                onClick={() => speakEnglish(currentStep.word.english, preferences.accent, 0.94)}
                className="h-10 rounded-xl text-[13px] font-semibold"
              >
                <Volume2 className="w-4 h-4" />
                <span>{t.listen}</span>
              </LiquidButton>
              <LiquidButton
                variant="glass"
                haptic="light"
                onClick={() => speakEnglish(currentStep.word.english, preferences.accent, 0.68)}
                className="h-10 rounded-xl text-[13px] font-semibold tabular-nums"
              >
                {t.slow}
              </LiquidButton>
            </div>
            {flipped ? (
              <div className="grid grid-cols-4 gap-1.5">
                <button type="button" onClick={() => handleCardRate('again')} className="h-11 rounded-xl text-[12px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 cursor-pointer">{copy.rateAgain}</button>
                <button type="button" onClick={() => handleCardRate('hard')} className="h-11 rounded-xl text-[12px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 cursor-pointer">{copy.rateHard}</button>
                <button type="button" onClick={() => handleCardRate('good')} className="h-11 rounded-xl text-[12px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-pointer">{copy.rateGood}</button>
                <button type="button" onClick={() => handleCardRate('easy')} className="h-11 rounded-xl text-[12px] font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 cursor-pointer">{copy.rateEasy}</button>
              </div>
            ) : (
              <LiquidButton
                variant="primary"
                haptic="light"
                onClick={() => setFlipped(true)}
                className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
              >
                {t.showAnswer}
              </LiquidButton>
            )}
          </div>
        )}

        {/* 3. GRAMMAR CHOICE */}
        {!done && currentStep.kind === 'grammar_choice' && (
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--accent-primary)]">
              <Sparkles className="w-4 h-4" />
              {t.grammarTitle}
            </span>
            {currentStep.item.context && (
              <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[13.5px] font-medium text-[var(--ink-primary)] italic leading-snug">
                “{currentStep.item.context}”
              </div>
            )}
            <p className="text-[14.5px] font-semibold text-[var(--ink-primary)] leading-snug">
              {currentStep.item.prompt[lang]}
            </p>
            <div className="flex flex-col gap-2">
              {currentStep.item.options.map((opt, idx) => {
                const isRight = idx === currentStep.item.correctIndex;
                const picked = pickedOption === idx;
                let cls = 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (pickedOption !== null) {
                  if (isRight) cls = 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  else if (picked) cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSingleChoicePick(idx, isRight)}
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-left text-[13.5px] font-medium border leading-snug cursor-pointer transition-colors ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {pickedOption !== null && (
              <>
                <div
                  className={`rounded-2xl p-3 text-[12.5px] leading-snug flex flex-col gap-1 ${
                    pickedOption === currentStep.item.correctIndex
                      ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30'
                      : 'bg-rose-500/12 text-rose-800 dark:text-rose-200 border border-rose-500/30'
                  }`}
                >
                  <span>{currentStep.item.explanation[lang]}</span>
                  {pickedOption !== currentStep.item.correctIndex && !currentStep.retry && (
                    <span className="text-[11px] font-semibold opacity-85">{t.queuedLater}</span>
                  )}
                </div>
                <LiquidButton variant="primary" haptic="light" onClick={advance} className="h-12 w-full rounded-2xl text-[14.5px] font-semibold">
                  {t.next}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {/* 4. CLOZE (Gap-fill in context) */}
        {!done && currentStep.kind === 'cloze' && (
          <div className="flex flex-col gap-3">
            <span className="text-[12px] font-bold text-[var(--accent-primary)]">
              {t.clozeTitle}
            </span>
            <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] p-4 flex flex-col gap-2">
              <p className="text-[15.5px] leading-[1.6] font-medium text-[var(--ink-primary)]">
                {currentStep.item.before}{' '}
                <span
                  className={`inline-block px-2 py-0.5 rounded-lg font-bold ${
                    pickedOption === null
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-dashed border-[var(--accent-primary)]/50'
                      : currentStep.item.options[pickedOption] === currentStep.item.answer
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-200'
                      : 'bg-rose-500/20 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  {pickedOption === null ? '______' : currentStep.item.answer}
                </span>{' '}
                {currentStep.item.after}
              </p>
              <p className="text-[12px] text-[var(--ink-muted)] leading-snug">
                {currentStep.item.translation[lang]}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {currentStep.item.options.map((opt, idx) => {
                const isRight = opt === currentStep.item.answer;
                const picked = pickedOption === idx;
                let cls = 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (pickedOption !== null) {
                  if (isRight) cls = 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  else if (picked) cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSingleChoicePick(idx, isRight)}
                    className={`min-h-[46px] rounded-2xl px-3 py-2 text-[13.5px] font-semibold border cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {pickedOption !== null && (
              <>
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12.5px] text-[var(--ink-secondary)] leading-snug flex flex-col gap-1">
                  <span>{currentStep.item.explanation[lang]}</span>
                  {currentStep.item.options[pickedOption] !== currentStep.item.answer && !currentStep.retry && (
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      {t.queuedLater}
                    </span>
                  )}
                </div>
                <LiquidButton variant="primary" haptic="light" onClick={advance} className="h-12 w-full rounded-2xl text-[14.5px] font-semibold">
                  {t.next}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {/* 5. ERROR SPOT & FIX */}
        {!done && currentStep.kind === 'error_fix' && (
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-rose-600 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4" />
              {t.errorTitle}
            </span>
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-[14.5px] font-medium text-[var(--ink-primary)] leading-snug">
              {currentStep.item.brokenSentence}
            </div>
            <div className="flex flex-col gap-2">
              {currentStep.item.options.map((opt, idx) => {
                const isRight = idx === currentStep.item.correctIndex;
                const picked = pickedOption === idx;
                let cls = 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (pickedOption !== null) {
                  if (isRight) cls = 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  else if (picked) cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSingleChoicePick(idx, isRight)}
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-left text-[13.5px] font-medium border leading-snug cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {pickedOption !== null && (
              <>
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12.5px] text-[var(--ink-secondary)] leading-snug flex flex-col gap-1">
                  <span>{currentStep.item.explanation[lang]}</span>
                  {pickedOption !== currentStep.item.correctIndex && !currentStep.retry && (
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      {t.queuedLater}
                    </span>
                  )}
                </div>
                <LiquidButton variant="primary" haptic="light" onClick={advance} className="h-12 w-full rounded-2xl text-[14.5px] font-semibold">
                  {t.next}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {/* 6. REGISTER UPGRADE (B1 -> C1/C2) */}
        {!done && currentStep.kind === 'register_upgrade' && (
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-indigo-600 dark:text-indigo-300">
              <ArrowRight className="w-4 h-4" />
              {t.upgradeTitle}
            </span>
            <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/25 p-3.5 flex flex-col gap-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                {t.plainLabel}
              </span>
              <p className="text-[14px] font-medium text-[var(--ink-primary)] leading-snug">
                “{currentStep.item.plainSentence}”
              </p>
              <span className="text-[11.5px] text-[var(--ink-muted)] mt-1">
                {currentStep.item.goalLabel[lang]}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {currentStep.item.options.map((opt, idx) => {
                const isRight = idx === currentStep.item.correctIndex;
                const picked = pickedOption === idx;
                let cls = 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (pickedOption !== null) {
                  if (isRight) cls = 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  else if (picked) cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSingleChoicePick(idx, isRight)}
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-left text-[13px] font-medium border leading-snug cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {pickedOption !== null && (
              <>
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12.5px] text-[var(--ink-secondary)] leading-snug">
                  {currentStep.item.explanation[lang]}
                </div>
                <LiquidButton variant="primary" haptic="light" onClick={advance} className="h-12 w-full rounded-2xl text-[14.5px] font-semibold">
                  {t.next}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {/* 7. LISTENING (strictly same CEFR distractors) */}
        {!done && currentStep.kind === 'listen_pick' && (
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--accent-primary)]">
              <Headphones className="w-4 h-4" />
              {t.listenTitle} · {currentStep.target.cefr}
            </span>
            <p className="text-[14px] font-semibold text-[var(--ink-primary)] leading-snug">
              {t.listenPrompt}
            </p>
            <div className="rounded-3xl bg-[var(--accent-soft)]/70 border border-[var(--accent-primary)]/25 p-5 flex items-center justify-center gap-3">
              <LiquidButton
                variant="primary"
                haptic="medium"
                onClick={() => speakEnglish(currentStep.target.english, preferences.accent, 0.94)}
                className="h-12 rounded-2xl px-5 text-[14px] font-bold"
              >
                <Volume2 className="w-5 h-5" />
                <span>{t.listen}</span>
              </LiquidButton>
              <LiquidButton
                variant="glass"
                haptic="light"
                onClick={() => speakEnglish(currentStep.target.english, preferences.accent, 0.65)}
                className="h-12 rounded-2xl px-4 text-[13.5px] font-bold tabular-nums"
              >
                {t.slow}
              </LiquidButton>
            </div>
            <div className="flex flex-col gap-2">
              {currentStep.options.map((opt, idx) => {
                const isRight = opt.id === currentStep.target.id;
                const picked = pickedOption === idx;
                let cls = 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (pickedOption !== null) {
                  if (isRight) cls = 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  else if (picked) cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSingleChoicePick(idx, isRight)}
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2 text-left text-[13.5px] font-medium border flex items-center justify-between gap-2 cursor-pointer ${cls}`}
                  >
                    <span className="truncate">{getTranslation(opt)}</span>
                    {pickedOption !== null && isRight && (
                      <span className="text-[11px] font-mono opacity-80 shrink-0">
                        {opt.english}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {pickedOption !== null && (
              <>
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12.5px] text-[var(--ink-secondary)] flex flex-col gap-0.5">
                  <strong className="text-[var(--ink-primary)]">
                    {currentStep.target.english} <span className="font-mono font-normal text-[var(--ink-muted)]">{currentStep.target.ipa}</span>
                  </strong>
                  <span>{currentStep.target.exampleEn}</span>
                </div>
                <LiquidButton variant="primary" haptic="light" onClick={advance} className="h-12 w-full rounded-2xl text-[14.5px] font-semibold">
                  {t.next}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {/* 8. READING + TAP-TO-TRANSLATE + COMPREHENSION */}
        {!done && currentStep.kind === 'read_comprehend' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--accent-primary)]">
                <BookOpen className="w-4 h-4" />
                {t.readTitle}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => speakEnglish(currentStep.block.passageEn, preferences.accent, 0.72)}
                  className="h-7 px-2 rounded-lg text-[10.5px] font-bold bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] cursor-pointer"
                >
                  {t.slow}
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentStep.block.passageEn, preferences.accent, 0.94)}
                  className="h-8 w-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2">
              <h3 className="font-display text-[14.5px] font-bold text-[var(--ink-primary)]">
                {currentStep.block.title[lang]}
              </h3>
              <p className="text-[11px] text-[var(--ink-muted)]">{t.tapHint}</p>
              <div className="flex flex-wrap gap-x-1 gap-y-0.5 text-[14px] leading-[1.6]">
                {currentStep.block.passageEn.split(/\s+/).map((raw, i) => {
                  const clean = raw.replace(/[^a-zA-Z'-]/g, '');
                  const known = lookupMap.has(clean.toLowerCase());
                  const active = tappedWord?.toLowerCase() === clean.toLowerCase();
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (!clean) return;
                        setTappedWord(clean);
                        speakEnglish(clean, preferences.accent, 0.9);
                      }}
                      className={`rounded-md px-0.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-primary)] text-white'
                          : known
                          ? 'underline decoration-[var(--accent-primary)]/55 decoration-dotted underline-offset-4 text-[var(--ink-primary)] font-medium'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {raw}
                    </button>
                  );
                })}
              </div>
            </div>

            {tappedWord && (
              <div className="rounded-2xl bg-[var(--accent-soft)] px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[13px] font-bold text-[var(--ink-primary)]">{tappedWord}</span>
                  <span className="text-[11.5px] text-[var(--ink-secondary)]">
                    {tappedEntry
                      ? lang === 'uk'
                        ? tappedEntry.translationUk
                        : tappedEntry.translationRu
                      : t.notSavedYet}
                  </span>
                </div>
                {!tappedEntry && (
                  <button
                    type="button"
                    aria-label="Save word"
                    onClick={() => {
                      saveEntry({
                        english: tappedWord,
                        translationRu: '',
                        translationUk: '',
                        ipa: '',
                        kind: 'word',
                        pos: 'other',
                        cefr: effectiveUnit?.level === 'A0' ? 'A1' : effectiveUnit?.level ?? 'B1',
                        exampleEn: currentStep.block.passageEn,
                        status: 'new',
                        source: 'user',
                      });
                      triggerHaptic('success');
                    }}
                    className="h-8 px-2.5 rounded-full bg-[var(--accent-primary)] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>+</span>
                  </button>
                )}
              </div>
            )}

            <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug pt-1">
              {currentStep.block.question.prompt[lang]}
            </p>
            <div className="flex flex-col gap-1.5">
              {currentStep.block.question.options.map((opt, idx) => {
                const isRight = idx === currentStep.block.question.correctIndex;
                const picked = pickedOption === idx;
                let cls = 'bg-[var(--glass-bg-subtle)] text-[var(--ink-primary)] border-[var(--divider-hairline)]';
                if (pickedOption !== null) {
                  if (isRight) cls = 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200 border-emerald-500/50';
                  else if (picked) cls = 'bg-rose-500/18 text-rose-700 dark:text-rose-200 border-rose-500/50';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSingleChoicePick(idx, isRight)}
                    className={`min-h-[44px] w-full rounded-2xl px-3.5 py-2 text-left text-[13px] font-medium border leading-snug cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {pickedOption !== null && (
              <>
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12px] text-[var(--ink-secondary)] leading-snug">
                  {currentStep.block.question.explanation[lang]}
                </div>
                <LiquidButton variant="primary" haptic="light" onClick={advance} className="h-12 w-full rounded-2xl text-[14.5px] font-semibold">
                  {t.next}
                </LiquidButton>
              </>
            )}
          </div>
        )}

        {/* 9. BUILD SENTENCE */}
        {!done && currentStep.kind === 'build_sentence' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[var(--accent-primary)]">
                {t.buildTitle}
              </span>
              <button
                type="button"
                onClick={() => speakEnglish(currentStep.sentence, preferences.accent, 0.85)}
                className="h-8 px-2.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center gap-1 text-[11.5px] font-bold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t.listen}</span>
              </button>
            </div>
            <div className="min-h-[76px] rounded-2xl bg-[var(--glass-bg-subtle)] border border-dashed border-[var(--accent-primary)]/40 p-3 flex flex-wrap gap-1.5 content-start">
              {builtTiles.map((tileIdx) => (
                <button
                  key={tileIdx}
                  type="button"
                  onClick={() => {
                    if (buildChecked !== null) return;
                    setBuiltTiles((prev) => prev.filter((x) => x !== tileIdx));
                    triggerHaptic('selection');
                  }}
                  className="rounded-xl px-3 py-1.5 text-[13px] font-semibold bg-[var(--accent-primary)] text-white cursor-pointer"
                >
                  {currentStep.tiles[tileIdx]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {currentStep.tiles.map((word, idx) => {
                const used = builtTiles.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={used || buildChecked !== null}
                    onClick={() => {
                      setBuiltTiles((prev) => [...prev, idx]);
                      triggerHaptic('selection');
                    }}
                    className={`rounded-xl px-3 py-2 text-[13px] font-semibold border transition-opacity cursor-pointer ${
                      used
                        ? 'opacity-25 bg-[var(--glass-bg-subtle)] border-[var(--divider-hairline)]'
                        : 'bg-white/85 dark:bg-slate-900/70 text-[var(--ink-primary)] border-[var(--glass-border)]'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
            {buildChecked !== null && (
              <div
                className={`rounded-2xl p-3 text-[13px] font-medium leading-snug ${
                  buildChecked
                    ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200'
                    : 'bg-rose-500/18 text-rose-700 dark:text-rose-200'
                }`}
              >
                {buildChecked ? `✓ ${currentStep.sentence}` : currentStep.sentence}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {buildChecked === null ? (
                <>
                  <LiquidButton
                    variant="glass"
                    haptic="light"
                    onClick={() => setBuiltTiles([])}
                    className="h-11 rounded-2xl text-[13px] font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.clear}
                  </LiquidButton>
                  <LiquidButton
                    variant="primary"
                    haptic="medium"
                    disabled={builtTiles.length === 0}
                    onClick={handleCheckBuild}
                    className="h-11 rounded-2xl text-[13.5px] font-semibold"
                  >
                    {t.check}
                  </LiquidButton>
                </>
              ) : (
                <LiquidButton
                  variant="primary"
                  haptic="light"
                  onClick={advance}
                  className="col-span-2 h-12 rounded-2xl text-[14.5px] font-semibold"
                >
                  {t.next}
                </LiquidButton>
              )}
            </div>
          </div>
        )}

        {/* 10. SPEAK & WRITE DRILL */}
        {!done && currentStep.kind === 'speak_drill' && (
          <div className="flex flex-col gap-3">
            <span className="text-[12px] font-bold text-[var(--accent-primary)]">
              {t.speakTitle}
            </span>
            <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-4 flex flex-col gap-2 text-center">
              {currentStep.speakingPrompt && (
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {currentStep.speakingPrompt[lang]}
                </span>
              )}
              <p className="font-display text-[16.5px] font-bold text-[var(--ink-primary)] leading-snug">
                {currentStep.speakingTarget}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <LiquidButton
                  variant="glass"
                  haptic="light"
                  onClick={() => speakEnglish(currentStep.speakingTarget, preferences.accent, 0.9)}
                  className="h-9 rounded-xl px-3 text-[12.5px] font-semibold"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{t.listen}</span>
                </LiquidButton>
                {isSpeechRecognitionSupported() && (
                  <LiquidButton
                    variant={listeningMic ? 'primary' : 'glass'}
                    haptic="medium"
                    onClick={() => handleStartMic(currentStep.speakingTarget)}
                    className="h-9 rounded-xl px-3 text-[12.5px] font-semibold"
                  >
                    {listeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{listeningMic ? t.listeningNow : t.speakBtn}</span>
                  </LiquidButton>
                )}
              </div>
              {spokenTranscript && (
                <p className="text-[12.5px] text-[var(--ink-secondary)]">
                  “{spokenTranscript}” ·{' '}
                  <strong className={speakScore !== null && speakScore >= 65 ? 'text-emerald-600' : 'text-amber-600'}>
                    {speakScore}%
                  </strong>
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] text-[var(--ink-muted)] leading-snug">
                {currentStep.writingPrompt ? currentStep.writingPrompt[lang] : t.writeLabel}
              </span>
              <div className="flex items-center gap-2">
                <input
                  value={typedAnswer}
                  onChange={(e) => {
                    setTypedAnswer(e.target.value);
                    setTypeChecked(null);
                  }}
                  placeholder="..."
                  className="flex-1 h-11 rounded-2xl px-3.5 text-[14px] bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] text-[var(--ink-primary)] outline-none"
                />
                <LiquidButton
                  variant="glass"
                  haptic="medium"
                  onClick={() => handleCheckTyping(currentStep.writingAnswer)}
                  className="h-11 rounded-2xl px-3.5 text-[13px] font-semibold shrink-0"
                >
                  {t.check}
                </LiquidButton>
              </div>
              {typeChecked !== null && (
                <span
                  className={`text-[12.5px] font-semibold ${
                    typeChecked ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-500'
                  }`}
                >
                  {typeChecked ? `✓ ${currentStep.writingAnswer}` : currentStep.writingAnswer}
                </span>
              )}
            </div>

            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={advance}
              className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
            >
              {stepIndex + 1 < queue.length ? t.next : t.finish}
            </LiquidButton>
          </div>
        )}

        {/* COMPLETION SUMMARY */}
        {done && (
          <div className="flex flex-col items-center text-center gap-3.5 py-4">
            <div className="relative h-20 w-20 rounded-full bg-gradient-to-br from-amber-400/25 to-orange-500/25 border border-amber-400/40 flex items-center justify-center animate-bounce">
              <Flame className="w-10 h-10 text-amber-500 fill-amber-500/30" strokeWidth={2} />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[21px] font-bold text-[var(--ink-primary)]">
                {copy.doneTitle}
              </h3>
              <p className="text-[13px] font-semibold text-amber-500">
                {completionResult?.streakExtendedToday ? t.streakLive : t.streakActive} ·{' '}
                {completionResult?.newStreakDays ?? 1} {t.days}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold border ${
                masteredNow
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-500/35'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-200 border-amber-500/35'
              }`}
            >
              {masteredNow && <Star className="w-3.5 h-3.5 fill-current" />}
              {masteredNow ? t.masteredBadge : t.improveBadge}
            </span>

            <div className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-4 grid grid-cols-2 gap-3 tabular-nums">
              <div className="flex flex-col">
                <span className="font-display text-[22px] font-bold text-[var(--accent-primary)]">
                  +{completionResult?.xpEarned ?? 25} XP
                </span>
                <span className="text-[11.5px] text-[var(--ink-muted)]">XP</span>
              </div>
              <div className="flex flex-col">
                <span className="font-display text-[22px] font-bold text-[var(--ink-primary)]">
                  {accuracyPct}%
                </span>
                <span className="text-[11.5px] text-[var(--ink-muted)]">
                  <Check className="inline w-3.5 h-3.5 text-emerald-500 mr-0.5" />
                  {t.accuracy}
                </span>
              </div>
            </div>

            {mistakesQueued > 0 && (
              <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {t.mistakesReviewed} <strong>{mistakesQueued}</strong>
              </p>
            )}

            <div className="w-full flex flex-col gap-2">
              {fullLesson?.nextLessonId && onOpenLessonId && (
                <LiquidButton
                  variant="primary"
                  haptic="medium"
                  onClick={() => onOpenLessonId(fullLesson.nextLessonId!)}
                  className="h-12 w-full rounded-2xl text-[14px] font-semibold"
                >
                  <span>{t.nextLessonBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </LiquidButton>
              )}
              <div className="w-full grid grid-cols-2 gap-2">
                {effectiveUnit && (
                  <LiquidButton
                    variant="glass"
                    haptic="light"
                    onClick={restartUnit}
                    className="h-12 rounded-2xl text-[13.5px] font-semibold"
                  >
                    {t.againBtn}
                  </LiquidButton>
                )}
                <LiquidButton
                  variant={fullLesson?.nextLessonId && onOpenLessonId ? 'glass' : 'primary'}
                  haptic="medium"
                  onClick={onClose}
                  className={`${effectiveUnit ? '' : 'col-span-2'} h-12 rounded-2xl text-[14px] font-semibold`}
                >
                  {copy.doneBtn}
                </LiquidButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
