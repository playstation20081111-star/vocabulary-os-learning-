import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  Loader2,
  Play,
  Repeat,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { recordLearningEvent, recordUserError, synthesizeServerSpeech } from '../../app/ecosystemApi';
import { emitIslandPulse, setIslandMedia } from '../../app/dynamic-island-bus';
import { speakEnglish, stopSpeaking } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import type { ListeningMaterialRecord, MediaGlossaryItem } from '../../contracts/ecosystem';
import type { CefrLevel } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface ListeningPlayerSheetProps {
  material: ListeningMaterialRecord | null;
  onClose: () => void;
  onCompleted?: (id: string) => void;
}

const SPEEDS = [0.65, 0.85, 1.0, 1.25] as const;

function scoreDictation(target: string, attempt: string): {
  accuracy: number;
  tokens: Array<{ word: string; ok: boolean }>;
} {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const expected = clean(target);
  const actual = clean(attempt);
  if (expected.length === 0) return { accuracy: 0, tokens: [] };
  let matches = 0;
  const tokens = expected.map((word, idx) => {
    const ok = actual[idx] === word || actual.includes(word);
    if (actual[idx] === word) matches += 1;
    else if (actual.includes(word)) matches += 0.6;
    return { word, ok: actual[idx] === word };
  });
  return {
    accuracy: Math.min(100, Math.round((matches / expected.length) * 100)),
    tokens,
  };
}

export function ListeningPlayerSheet({
  material,
  onClose,
  onCompleted,
}: ListeningPlayerSheetProps) {
  const { preferences } = useAuth();
  const { saveEntry, entries } = useVocabulary();
  const lang = preferences.uiLanguage;

  const [tab, setTab] = useState<'audio' | 'words' | 'quiz' | 'dictation'>('audio');
  const [speed, setSpeed] = useState<number>(0.95);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSegIdx, setActiveSegIdx] = useState<number | null>(null);
  const [showTranscript, setShowTranscript] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [dictInput, setDictInput] = useState('');
  const [dictResult, setDictResult] = useState<{
    accuracy: number;
    tokens: Array<{ word: string; ok: boolean }>;
  } | null>(null);
  const [loggedDone, setLoggedDone] = useState(false);
  const [ttsBusyIdx, setTtsBusyIdx] = useState<number | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setTab('audio');
    setIsPlaying(false);
    setActiveSegIdx(null);
    setShowTranscript(true);
    setShowTranslation(false);
    setAnswers({});
    setDictInput('');
    setDictResult(null);
    setLoggedDone(false);
    setTtsBusyIdx(null);
    setTtsNotice(null);
    stopSpeaking();
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    return () => {
      stopSpeaking();
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
    };
  }, [material?.id]);

  if (!material) return null;

  const t = {
    audioTab: lang === 'uk' ? 'Аудіо' : lang === 'ru' ? 'Аудио' : 'Audio',
    wordsTab: lang === 'uk' ? 'Слова' : lang === 'ru' ? 'Слова' : 'Words',
    quizTab: lang === 'uk' ? 'Тест' : lang === 'ru' ? 'Тест' : 'Quiz',
    dictTab: lang === 'uk' ? 'Диктант' : lang === 'ru' ? 'Диктант' : 'Dictation',
    playAll: lang === 'uk' ? 'Грати все' : lang === 'ru' ? 'Играть всё' : 'Play all',
    stop: lang === 'uk' ? 'Стоп' : lang === 'ru' ? 'Стоп' : 'Stop',
    transcript: lang === 'uk' ? 'Текст' : lang === 'ru' ? 'Текст' : 'Transcript',
    translate: lang === 'uk' ? 'Переклад' : lang === 'ru' ? 'Перевод' : 'Translation',
    listenLine: lang === 'uk' ? 'Слухати фразу' : lang === 'ru' ? 'Слушать фразу' : 'Play sentence',
    checkDict: lang === 'uk' ? 'Перевірити' : lang === 'ru' ? 'Проверить' : 'Check',
    markDone: lang === 'uk' ? 'Завершити' : lang === 'ru' ? 'Завершить' : 'Complete',
    done: lang === 'uk' ? 'Виконано!' : lang === 'ru' ? 'Выполнено!' : 'Completed!',
  };

  const handlePlayAll = () => {
    if (isPlaying) {
      stopSpeaking();
      setIsPlaying(false);
      setActiveSegIdx(null);
      return;
    }
    setIsPlaying(true);
    let idx = 0;
    const playNext = () => {
      if (idx >= material.segments.length) {
        setIsPlaying(false);
        setActiveSegIdx(null);
        return;
      }
      const seg = material.segments[idx];
      setActiveSegIdx(idx);
      idx += 1;
      const ok = speakEnglish(seg.textEn, seg.accentHint, speed, playNext);
      if (!ok) {
        setIsPlaying(false);
        setActiveSegIdx(null);
      }
    };
    playNext();
  };

  const handlePlayLine = async (idx: number) => {
    const seg = material.segments[idx];
    if (!seg) return;
    stopSpeaking();
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    setIsPlaying(true);
    setActiveSegIdx(idx);
    setTtsBusyIdx(idx);
    setTtsNotice(null);
    try {
      const tts = await synthesizeServerSpeech({
        text: seg.textEn,
        accent: seg.accentHint,
        linkedEntityType: 'listening_seg',
        linkedEntityId: material.id,
      });
      setTtsBusyIdx(null);
      const audio = new Audio(tts.streamUrl);
      audio.playbackRate = Math.min(1.25, Math.max(0.65, speed));
      audioElRef.current = audio;
      setTtsNotice(
        tts.cached
          ? lang === 'uk'
            ? `HD-аудіо з кешу (${tts.provider})`
            : lang === 'ru'
            ? `HD-аудио из кэша (${tts.provider})`
            : `HD Audio (cached · ${tts.provider})`
          : lang === 'uk'
          ? `HD-аудіо (${tts.provider})`
          : lang === 'ru'
          ? `HD-аудио (${tts.provider})`
          : `HD Audio (${tts.provider})`
      );
      audio.onended = () => {
        setIsPlaying(false);
        setActiveSegIdx(null);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        setActiveSegIdx(null);
      };
      await audio.play();
    } catch {
      setTtsBusyIdx(null);
      setTtsNotice(
        lang === 'uk'
          ? 'Озвучення пристрою (безкоштовний резерв)'
          : lang === 'ru'
          ? 'Озвучка устройства (бесплатный резерв)'
          : 'Browser voice fallback'
      );
      const ok = speakEnglish(seg.textEn, seg.accentHint, speed, () => {
        setIsPlaying(false);
        setActiveSegIdx(null);
      });
      if (!ok) {
        setIsPlaying(false);
        setActiveSegIdx(null);
      }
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
        exampleEn: material.segments[0]?.textEn ?? '',
        source: 'user',
      });
    }
    setSavedWords((prev) => new Set(prev).add(item.word.toLowerCase()));
    triggerHaptic('success');
  };

  const handleAnswer = (
    qId: string,
    oi: number,
    correctIdx: number,
    prompt: string,
    options: string[],
    explanation: string
  ) => {
    if (answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: oi }));
    if (oi === correctIdx) {
      triggerHaptic('success');
    } else {
      triggerHaptic('error');
      void recordUserError({
        sourceType: 'listening',
        sourceId: material.id,
        cefr: material.cefr,
        prompt,
        userAnswer: options[oi] ?? '',
        correctAnswer: options[correctIdx] ?? '',
        explanation,
      }).catch(() => {});
    }
  };

  const handleCheckDictation = () => {
    const res = scoreDictation(material.dictationSentence, dictInput);
    setDictResult(res);
    triggerHaptic(res.accuracy >= 80 ? 'success' : 'light');
  };

  const handleComplete = async () => {
    if (loggedDone) return;
    const total = material.questions.length;
    const correct = material.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const score = dictResult
      ? Math.round((dictResult.accuracy + (total > 0 ? (correct / total) * 100 : 100)) / 2)
      : total > 0
      ? Math.round((correct / total) * 100)
      : 100;
    try {
      await recordLearningEvent({
        eventType: 'listening_completed',
        entityId: material.id,
        cefr: material.cefr,
        score,
      });
    } catch {
      // ignore transient error
    }
    setLoggedDone(true);
    emitIslandPulse({
      kind: 'audio',
      title: material.title[lang],
      badge: `${score}%`,
      accent: 'emerald',
      durationMs: 3600,
    });
    onCompleted?.(material.id);
    triggerHaptic('success');
  };

  const content = (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-md">
      <div className="w-full max-w-[402px] h-[92dvh] rounded-t-[32px] bg-[var(--canvas-base)] border-t border-x border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        <header className="px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="min-w-0 flex-1">
            <span className="text-[10.5px] font-bold uppercase tracking-wide text-cyan-600 dark:text-cyan-300">
              {material.cefr === 'A0' ? 'Pre-A1' : material.cefr} · {material.format.replace('_', ' ')} ·{' '}
              {material.accent === 'en-GB' ? 'UK' : 'US'} · {material.durationSec}s
            </span>
            <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)] leading-tight truncate">
              {material.title[lang]}
            </h2>
            <p className="text-[11.5px] text-[var(--ink-muted)] truncate">{material.summary[lang]}</p>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={() => {
              stopSpeaking();
              setIslandMedia(null);
              onClose();
            }}
            className="h-9 w-9 rounded-full p-0 shrink-0"
          >
            <X className="w-4 h-4" />
          </LiquidButton>
        </header>

        <div className="px-4 pt-2.5 pb-1 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)]">
            {(['audio', 'words', 'quiz', 'dictation'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTab(k);
                  triggerHaptic('selection');
                }}
                className={`h-8 rounded-xl text-[11px] font-bold cursor-pointer ${
                  tab === k ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--ink-muted)]'
                }`}
              >
                {k === 'audio' ? t.audioTab : k === 'words' ? t.wordsTab : k === 'quiz' ? t.quizTab : t.dictTab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {tab === 'audio' && (
            <>
              {material.audioStatus === 'audio_ready' && material.audioAssetId && (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-3 flex flex-col gap-1.5 shrink-0">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {lang === 'uk' ? 'Готовий студійний аудіофайл' : lang === 'ru' ? 'Готовый аудиофайл (сервер)' : 'Ready audio file'}
                  </span>
                  <audio
                    controls
                    src={`/api/media/${material.audioAssetId}/stream`}
                    onPlay={() =>
                      setIslandMedia({ active: true, title: material.title[lang], mode: 'listening' })
                    }
                    onPause={() => setIslandMedia(null)}
                    onEnded={() => setIslandMedia(null)}
                    className="w-full h-9"
                  />
                </div>
              )}
              {ttsNotice && (
                <span className="text-[10.5px] font-medium text-[var(--ink-muted)] px-1">{ttsNotice}</span>
              )}
              <div className="rounded-2xl bg-gradient-to-br from-cyan-500/14 to-blue-500/10 border border-[var(--glass-border)] p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <LiquidButton
                    variant={isPlaying ? 'primary' : 'glass'}
                    haptic="medium"
                    onClick={handlePlayAll}
                    className="h-10 rounded-xl px-4 text-[12.5px] font-bold"
                  >
                    {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? t.stop : t.playAll}</span>
                  </LiquidButton>
                  <div className="flex items-center gap-1">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={`h-7 px-2 rounded-lg text-[10.5px] font-bold tabular-nums cursor-pointer ${
                          speed === s
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-white/60 dark:bg-slate-800/70 text-[var(--ink-muted)]'
                        }`}
                      >
                        {s}×
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="h-8 px-2.5 rounded-xl bg-white/60 dark:bg-slate-800/70 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showTranscript ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{t.transcript}</span>
                  </button>
                  {lang !== 'en' && (
                    <button
                      type="button"
                      onClick={() => setShowTranslation((v) => !v)}
                      className="h-8 px-2.5 rounded-xl bg-white/60 dark:bg-slate-800/70 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span>{t.translate}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {material.segments.map((seg, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-3 border transition-colors ${
                      activeSegIdx === idx
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--glass-bg-subtle)] border-[var(--divider-hairline)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10.5px] font-bold uppercase text-[var(--accent-primary)]">
                        {seg.speaker}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handlePlayLine(idx)}
                        className="h-7 px-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {ttsBusyIdx === idx ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Repeat className="w-3 h-3" />
                        )}
                        <span>Play</span>
                      </button>
                    </div>
                    {showTranscript ? (
                      <p className="text-[13.5px] leading-relaxed text-[var(--ink-primary)]">{seg.textEn}</p>
                    ) : (
                      <p className="text-[12px] italic text-[var(--ink-muted)]">•••••••</p>
                    )}
                    {showTranslation && lang !== 'en' && (
                      <p className="mt-1.5 pt-1.5 border-t border-[var(--divider-hairline)] text-[12.5px] text-[var(--ink-secondary)]">
                        {lang === 'uk' ? seg.textUk : seg.textRu}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'words' && (
            <div className="flex flex-col gap-2">
              {material.hardWords.map((w) => {
                const isSaved = savedWords.has(w.word.toLowerCase());
                return (
                  <div
                    key={w.word}
                    className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-[var(--ink-primary)]">{w.word}</span>
                        <span className="text-[11px] font-mono text-[var(--ink-muted)]">{w.ipa}</span>
                      </div>
                      <span className="text-[12.5px] text-[var(--ink-secondary)]">
                        {lang === 'uk' ? w.translationUk : w.translationRu}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakEnglish(w.word, material.accent, 0.85)}
                        className="h-8 w-8 rounded-full bg-[var(--accent-soft)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveWord(w)}
                        className="h-8 w-8 rounded-full border border-[var(--glass-border)] inline-flex items-center justify-center cursor-pointer"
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
                      <p className="text-[12px] text-[var(--ink-secondary)]">{q.explanation[lang]}</p>
                    )}
                  </div>
                );
              })}

              <LiquidButton
                variant={loggedDone ? 'glass' : 'primary'}
                haptic="medium"
                onClick={() => void handleComplete()}
                className="h-11 rounded-2xl text-[13.5px] font-bold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{loggedDone ? t.done : t.markDone}</span>
              </LiquidButton>
            </div>
          )}

          {tab === 'dictation' && (
            <div className="flex flex-col gap-3">
              <LiquidButton
                variant="glass"
                haptic="light"
                onClick={() => speakEnglish(material.dictationSentence, material.accent, speed)}
                className="h-11 rounded-2xl text-[13px] font-bold"
              >
                <Volume2 className="w-4 h-4" />
                <span>{t.listenLine} ({speed}×)</span>
              </LiquidButton>
              <textarea
                rows={3}
                value={dictInput}
                onChange={(e) => setDictInput(e.target.value)}
                placeholder="Type exactly what you hear…"
                className="liquid-input w-full rounded-2xl p-3 text-[13.5px] text-[var(--ink-primary)] resize-none"
              />
              <LiquidButton
                variant="primary"
                haptic="medium"
                disabled={!dictInput.trim()}
                onClick={handleCheckDictation}
                className="h-11 rounded-2xl text-[13.5px] font-bold"
              >
                <span>{t.checkDict}</span>
              </LiquidButton>
              {dictResult && (
                <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] p-3.5 flex flex-col gap-2">
                  <span className="font-display text-[16px] font-bold text-[var(--ink-primary)] tabular-nums">
                    {dictResult.accuracy}%
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {dictResult.tokens.map((tok, i) => (
                      <span
                        key={i}
                        className={`rounded-lg px-2 py-0.5 text-[12.5px] font-semibold ${
                          tok.ok
                            ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-200'
                            : 'bg-rose-500/18 text-rose-700 dark:text-rose-200'
                        }`}
                      >
                        {tok.word}
                      </span>
                    ))}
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
