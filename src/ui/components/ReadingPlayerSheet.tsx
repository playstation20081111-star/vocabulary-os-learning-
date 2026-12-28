import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Languages,
  Loader2,
  Play,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import {
  evaluateWriting,
  recordLearningEvent,
  recordUserError,
} from '../../app/ecosystemApi';
import { speakEnglish, stopSpeaking } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import type {
  MediaGlossaryItem,
  ReadingMaterialRecord,
  WritingEvaluationResult,
} from '../../contracts/ecosystem';
import type { CefrLevel } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface ReadingPlayerSheetProps {
  material: ReadingMaterialRecord | null;
  onClose: () => void;
  onCompleted?: (id: string) => void;
}

const SPEEDS = [0.65, 0.85, 1.0, 1.25] as const;

export function ReadingPlayerSheet({
  material,
  onClose,
  onCompleted,
}: ReadingPlayerSheetProps) {
  const { preferences } = useAuth();
  const { saveEntry, entries } = useVocabulary();
  const lang = preferences.uiLanguage;

  const [tab, setTab] = useState<'text' | 'quiz' | 'retell'>('text');
  const [showParallel, setShowParallel] = useState(false);
  const [speed, setSpeed] = useState<number>(0.95);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeParaIdx, setActiveParaIdx] = useState<number | null>(null);

  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<MediaGlossaryItem | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loggedDone, setLoggedDone] = useState(false);

  const [retellText, setRetellText] = useState('');
  const [evalBusy, setEvalBusy] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<WritingEvaluationResult | null>(null);

  useEffect(() => {
    setTab('text');
    setShowParallel(false);
    setSelectedWord(null);
    setLookupResult(null);
    setLookupError(null);
    setAnswers({});
    setLoggedDone(false);
    setRetellText('');
    setEvalResult(null);
    setEvalError(null);
    setIsPlaying(false);
    setActiveParaIdx(null);
    stopSpeaking();
    return () => stopSpeaking();
  }, [material?.id]);

  const glossaryMap = useMemo(() => {
    const map = new Map<string, MediaGlossaryItem>();
    if (!material) return map;
    for (const g of material.glossary) {
      map.set(g.word.toLowerCase(), g);
    }
    return map;
  }, [material]);

  if (!material) return null;

  const t = {
    textTab: lang === 'uk' ? 'Текст' : lang === 'ru' ? 'Текст' : 'Text',
    quizTab: lang === 'uk' ? 'Питання' : lang === 'ru' ? 'Вопросы' : 'Quiz',
    retellTab: lang === 'uk' ? 'Переказ' : lang === 'ru' ? 'Пересказ' : 'Retell',
    listenAll: lang === 'uk' ? 'Слухати все' : lang === 'ru' ? 'Слушать всё' : 'Listen all',
    stop: lang === 'uk' ? 'Стоп' : lang === 'ru' ? 'Стоп' : 'Stop',
    parallel: lang === 'uk' ? 'Переклад' : lang === 'ru' ? 'Перевод' : 'Translation',
    tapHint:
      lang === 'uk'
        ? 'Натисніть на будь-яке слово для перекладу та озвучення'
        : lang === 'ru'
        ? 'Нажмите на любое слово для перевода и озвучки'
        : 'Tap any word to translate, hear IPA, or save it',
    saveWord: lang === 'uk' ? 'У словник' : lang === 'ru' ? 'В словарь' : 'Save',
    saved: lang === 'uk' ? 'Збережено' : lang === 'ru' ? 'Сохранено' : 'Saved',
    checkAi:
      lang === 'uk' ? 'Перевірити з AI' : lang === 'ru' ? 'Проверить с AI' : 'Check with AI',
    markRead:
      lang === 'uk' ? 'Позначити прочитаним' : lang === 'ru' ? 'Отметить прочитанным' : 'Mark read',
    doneRead: lang === 'uk' ? 'Прочитано!' : lang === 'ru' ? 'Прочитано!' : 'Completed!',
    lookupOnline:
      lang === 'uk' ? 'Перекласти через словник' : lang === 'ru' ? 'Найти перевод' : 'Look up translation',
    scoreLabel: lang === 'uk' ? 'Оцінка' : lang === 'ru' ? 'Оценка' : 'Score',
  };

  const parallelParagraphs =
    lang === 'uk' ? material.paragraphsUk : material.paragraphsRu;

  const handlePlayAll = () => {
    if (isPlaying) {
      stopSpeaking();
      setIsPlaying(false);
      setActiveParaIdx(null);
      return;
    }
    const accent = preferences.accent;
    setIsPlaying(true);
    let idx = 0;
    const playNext = () => {
      if (idx >= material.paragraphsEn.length) {
        setIsPlaying(false);
        setActiveParaIdx(null);
        return;
      }
      setActiveParaIdx(idx);
      const current = material.paragraphsEn[idx];
      idx += 1;
      const ok = speakEnglish(current, accent, speed, playNext);
      if (!ok) {
        setIsPlaying(false);
        setActiveParaIdx(null);
      }
    };
    playNext();
  };

  const handleWordTap = (rawToken: string) => {
    const clean = rawToken.replace(/[^a-zA-Z'’-]/g, '').trim();
    if (!clean) return;
    triggerHaptic('selection');
    setSelectedWord(clean);
    setLookupError(null);
    const lower = clean.toLowerCase();
    const direct = glossaryMap.get(lower);
    if (direct) {
      setLookupResult(direct);
      return;
    }
    // Check substring match for multi-word glossary items
    const partial = material.glossary.find((g) => g.word.toLowerCase().includes(lower) && lower.length >= 3);
    if (partial) {
      setLookupResult(partial);
      return;
    }
    setLookupResult(null);
  };

  const handleOnlineLookup = async () => {
    if (!selectedWord) return;
    setLookupBusy(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/enrich-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selectedWord, accent: preferences.accent }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as { error?: string }).error || 'Lookup failed');
      const e = (body as { entry: { english: string; ipa: string; translationRu: string; translationUk: string } }).entry;
      setLookupResult({
        word: e.english,
        ipa: e.ipa,
        translationRu: e.translationRu,
        translationUk: e.translationUk,
      });
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Lookup unavailable');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSaveWord = (item: MediaGlossaryItem) => {
    const exists = entries.some((e) => e.english.toLowerCase() === item.word.toLowerCase());
    if (!exists) {
      const band: CefrLevel = material.cefr === 'A0' ? 'A1' : material.cefr;
      saveEntry({
        english: item.word,
        translationRu: item.translationRu,
        translationUk: item.translationUk,
        ipa: item.ipa,
        kind: item.word.includes(' ') ? 'collocation' : 'word',
        pos: 'other',
        cefr: band,
        exampleEn: material.paragraphsEn[0] ?? '',
        source: 'user',
      });
    }
    setSavedWords((prev) => new Set(prev).add(item.word.toLowerCase()));
    triggerHaptic('success');
  };

  const handleAnswer = (qId: string, optIdx: number, correctIdx: number, prompt: string, options: string[], explanation: string) => {
    if (answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
    if (optIdx === correctIdx) {
      triggerHaptic('success');
    } else {
      triggerHaptic('error');
      void recordUserError({
        sourceType: 'reading',
        sourceId: material.id,
        cefr: material.cefr,
        prompt,
        userAnswer: options[optIdx] ?? '',
        correctAnswer: options[correctIdx] ?? '',
        explanation,
      }).catch(() => {});
    }
  };

  const handleMarkCompleted = async () => {
    if (loggedDone) return;
    const total = material.questions.length;
    const correct = material.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 100;
    try {
      await recordLearningEvent({
        eventType: 'reading_completed',
        entityId: material.id,
        cefr: material.cefr,
        score,
      });
    } catch {
      // ignore transient error
    }
    setLoggedDone(true);
    onCompleted?.(material.id);
    triggerHaptic('success');
  };

  const handleEvaluateRetell = async () => {
    if (retellText.trim().length < 10) return;
    setEvalBusy(true);
    setEvalError(null);
    try {
      const { evaluation } = await evaluateWriting({
        cefr: material.cefr,
        taskType: 'reading_retell',
        prompt: material.retellPrompt.en,
        text: retellText.trim(),
        uiLanguage: lang,
      });
      setEvalResult(evaluation);
      triggerHaptic('success');
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvalBusy(false);
    }
  };

  const content = (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-md">
      <div className="w-full max-w-[402px] h-[92dvh] rounded-t-[32px] bg-[var(--canvas-base)] border-t border-x border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="min-w-0 flex-1">
            <span className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--accent-primary)]">
              {material.cefr === 'A0' ? 'Pre-A1' : material.cefr} · {material.genre.replace('_', ' ')} ·{' '}
              {material.estimatedMinutes} min
            </span>
            <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)] leading-tight truncate">
              {material.title[lang]}
            </h2>
            <span className="text-[11px] text-[var(--ink-muted)]">
              {material.authorNote} · {material.wordCount} words
            </span>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            className="h-9 w-9 rounded-full p-0 shrink-0"
          >
            <X className="w-4 h-4" />
          </LiquidButton>
        </header>

        {/* Sub-tabs */}
        <div className="px-4 pt-2.5 pb-1 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)]">
            {(['text', 'quiz', 'retell'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTab(k);
                  triggerHaptic('selection');
                }}
                className={`h-8 rounded-xl text-[12px] font-bold cursor-pointer transition-colors ${
                  tab === k
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {k === 'text' ? t.textTab : k === 'quiz' ? `${t.quizTab} (${material.questions.length})` : t.retellTab}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {tab === 'text' && (
            <>
              {/* Audio & translation controls */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <LiquidButton
                  variant={isPlaying ? 'primary' : 'glass'}
                  haptic="light"
                  onClick={handlePlayAll}
                  className="h-9 rounded-xl px-3 text-[12px] font-semibold"
                >
                  {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? t.stop : t.listenAll}</span>
                </LiquidButton>
                <div className="flex items-center gap-1">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`h-7 px-2 rounded-lg text-[10.5px] font-bold tabular-nums cursor-pointer ${
                        speed === s
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                          : 'text-[var(--ink-muted)] bg-[var(--glass-bg-subtle)]'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
                {lang !== 'en' && (
                  <button
                    type="button"
                    onClick={() => setShowParallel((v) => !v)}
                    className={`h-8 px-2.5 rounded-xl text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer border ${
                      showParallel
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                        : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] border-[var(--glass-border)]'
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>{t.parallel}</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-[var(--ink-muted)]">{t.tapHint}</p>

              {/* Inline Word Lookup Card */}
              {selectedWord && (
                <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/25 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-display text-[15px] font-bold text-[var(--ink-primary)] truncate">
                        {lookupResult?.word ?? selectedWord}
                      </span>
                      {lookupResult?.ipa && (
                        <span className="text-[11.5px] font-mono text-[var(--accent-primary)]">
                          {lookupResult.ipa}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakEnglish(selectedWord, preferences.accent, 0.85)}
                        className="h-7 w-7 rounded-full bg-white/70 dark:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedWord(null)}
                        className="h-7 w-7 rounded-full bg-white/70 dark:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                      </button>
                    </div>
                  </div>
                  {lookupResult ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                        {lang === 'uk' ? lookupResult.translationUk : lookupResult.translationRu}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSaveWord(lookupResult)}
                        className="h-7 px-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {savedWords.has(lookupResult.word.toLowerCase()) ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <BookmarkPlus className="w-3 h-3" />
                        )}
                        <span>
                          {savedWords.has(lookupResult.word.toLowerCase()) ? t.saved : t.saveWord}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        disabled={lookupBusy}
                        onClick={() => void handleOnlineLookup()}
                        className="h-8 rounded-xl bg-[var(--accent-primary)] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {lookupBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>{t.lookupOnline}</span>
                      </button>
                      {lookupError && (
                        <span className="text-[11px] text-rose-600 dark:text-rose-300">{lookupError}</span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Paragraphs */}
              <div className="flex flex-col gap-3">
                {material.paragraphsEn.map((para, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-3 border transition-colors ${
                      activeParaIdx === idx
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--glass-bg-subtle)] border-[var(--divider-hairline)]'
                    }`}
                  >
                    <p className="text-[14.5px] leading-[1.65] text-[var(--ink-primary)]">
                      {para.split(/\s+/).map((tok, ti) => {
                        const clean = tok.replace(/[^a-zA-Z'’-]/g, '').toLowerCase();
                        const inGloss = glossaryMap.has(clean);
                        return (
                          <span key={ti}>
                            <button
                              type="button"
                              onClick={() => handleWordTap(tok)}
                              className={`inline cursor-pointer rounded px-[1px] hover:bg-[var(--accent-soft)] ${
                                inGloss ? 'underline decoration-[var(--accent-primary)]/60 decoration-dotted underline-offset-4 font-medium' : ''
                              }`}
                            >
                              {tok}
                            </button>{' '}
                          </span>
                        );
                      })}
                    </p>
                    {showParallel && lang !== 'en' && parallelParagraphs[idx] && (
                      <p className="mt-2 pt-2 border-t border-[var(--divider-hairline)] text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                        {parallelParagraphs[idx]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Glossary Strip */}
              <section className="flex flex-col gap-1.5 pt-1">
                <h3 className="text-[11.5px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">
                  Glossary ({material.glossary.length})
                </h3>
                <div className="flex flex-col gap-1.5">
                  {material.glossary.map((g) => {
                    const isSaved = savedWords.has(g.word.toLowerCase());
                    return (
                      <div
                        key={g.word}
                        className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-bold text-[var(--ink-primary)]">{g.word}</span>
                            <span className="text-[11px] font-mono text-[var(--ink-muted)]">{g.ipa}</span>
                          </div>
                          <span className="text-[12px] text-[var(--ink-secondary)]">
                            {lang === 'uk' ? g.translationUk : g.translationRu}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakEnglish(g.word, preferences.accent, 0.85)}
                            className="h-8 w-8 rounded-full bg-[var(--accent-soft)] inline-flex items-center justify-center cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveWord(g)}
                            className="h-8 w-8 rounded-full bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] inline-flex items-center justify-center cursor-pointer"
                          >
                            {isSaved ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <BookmarkPlus className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {tab === 'quiz' && (
            <div className="flex flex-col gap-3">
              {material.questions.map((q, qi) => {
                const picked = answers[q.id];
                const isAnswered = picked !== undefined;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2"
                  >
                    <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                      {qi + 1}. {q.prompt[lang]}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {q.options.map((opt, oi) => {
                        const isRight = oi === q.correctIndex;
                        const isPicked = picked === oi;
                        let cls = 'bg-white/60 dark:bg-slate-900/50 border-[var(--glass-border)] text-[var(--ink-primary)]';
                        if (isAnswered && isRight) {
                          cls = 'bg-emerald-500/18 border-emerald-500/50 text-emerald-800 dark:text-emerald-200';
                        } else if (isAnswered && isPicked && !isRight) {
                          cls = 'bg-rose-500/18 border-rose-500/50 text-rose-800 dark:text-rose-200';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={isAnswered}
                            onClick={() =>
                              handleAnswer(
                                q.id,
                                oi,
                                q.correctIndex,
                                q.prompt[lang],
                                q.options,
                                q.explanation[lang]
                              )
                            }
                            className={`rounded-xl border px-3 py-2 text-left text-[12.5px] font-medium cursor-pointer disabled:cursor-default ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <p className="text-[12px] text-[var(--ink-secondary)] leading-snug pt-0.5">
                        {q.explanation[lang]}
                      </p>
                    )}
                  </div>
                );
              })}

              <LiquidButton
                variant={loggedDone ? 'glass' : 'primary'}
                haptic="medium"
                onClick={() => void handleMarkCompleted()}
                className="h-11 rounded-2xl text-[13.5px] font-bold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{loggedDone ? t.doneRead : t.markRead}</span>
              </LiquidButton>
            </div>
          )}

          {tab === 'retell' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5">
                <p className="text-[13px] font-semibold text-[var(--ink-primary)] leading-snug">
                  {material.retellPrompt[lang]}
                </p>
              </div>
              <textarea
                rows={5}
                value={retellText}
                onChange={(e) => setRetellText(e.target.value)}
                placeholder="Write your retelling in English…"
                className="liquid-input w-full rounded-2xl p-3 text-[13.5px] leading-relaxed text-[var(--ink-primary)] resize-none"
              />
              <LiquidButton
                variant="primary"
                haptic="medium"
                disabled={evalBusy || retellText.trim().length < 10}
                onClick={() => void handleEvaluateRetell()}
                className="h-11 rounded-2xl text-[13.5px] font-bold"
              >
                {evalBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.checkAi}</span>
              </LiquidButton>

              {evalError && (
                <div className="rounded-2xl bg-rose-500/12 border border-rose-500/30 p-3 flex items-start gap-2 text-[12px] text-rose-700 dark:text-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{evalError}</span>
                </div>
              )}

              {evalResult && (
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[15px] font-bold text-[var(--ink-primary)]">
                      {t.scoreLabel}: {evalResult.overallScore}/100
                    </span>
                    <span className="text-[12px] font-bold text-[var(--accent-primary)]">
                      CEFR ~{evalResult.cefrEstimate}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                    {evalResult.feedback}
                  </p>
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-2.5 text-[12.5px] text-[var(--ink-primary)]">
                    {evalResult.correctedText}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
