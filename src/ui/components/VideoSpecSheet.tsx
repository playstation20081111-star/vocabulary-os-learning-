import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Info,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import {
  fetchVideoProgress,
  recordLearningEvent,
  recordUserError,
  saveVideoProgressApi,
  synthesizeServerSpeech,
} from '../../app/ecosystemApi';
import { emitIslandPulse, setIslandMedia } from '../../app/dynamic-island-bus';
import { speakEnglish, stopSpeaking } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import type { MediaGlossaryItem, VideoLessonSpec } from '../../contracts/ecosystem';
import type { CefrLevel } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface VideoSpecSheetProps {
  spec: VideoLessonSpec | null;
  onClose: () => void;
}

const VIDEO_SPEEDS = [0.75, 1.0, 1.25, 1.5] as const;

export function VideoSpecSheet({ spec, onClose }: VideoSpecSheetProps) {
  const { preferences } = useAuth();
  const { saveEntry, entries } = useVocabulary();
  const lang = preferences.uiLanguage;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [speed, setSpeed] = useState<number>(1);
  const [showSubs, setShowSubs] = useState(true);
  const [loopBackSec] = useState(5);
  const [resumeSec, setResumeSec] = useState(0);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    setPicked(null);
    setResumeSec(0);
    setCompleted(false);
    stopSpeaking();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (!spec) return;
    fetchVideoProgress(spec.id)
      .then((res) => {
        if (res.progress) {
          setResumeSec(res.progress.lastPositionSec);
          setCompleted(res.progress.completed);
        }
      })
      .catch(() => {});
    return () => {
      stopSpeaking();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [spec?.id]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  if (!spec) return null;

  const isYouTubeEmbed = Boolean(
    spec.streamUrl && spec.streamUrl.startsWith('https://www.youtube-nocookie.com/embed/')
  );
  const isPlayable = Boolean(spec.streamUrl && (spec.status === 'ready' || spec.status === 'linked_stream'));

  const t = {
    badgeReady: lang === 'uk' ? 'Відео готове' : lang === 'ru' ? 'Видео готово' : 'Video ready',
    badgePending:
      lang === 'uk'
        ? 'Сценарій готовий — завантажте відео в Адмінці'
        : lang === 'ru'
        ? 'Сценарий готов — загрузите видео в Админке'
        : 'Scenario ready — upload video in Admin',
    preWatch: lang === 'uk' ? 'Перед переглядом' : lang === 'ru' ? 'До просмотра' : 'Pre-watch task',
    whileWatch: lang === 'uk' ? 'Перевірка розуміння' : lang === 'ru' ? 'Проверка понимания' : 'While-watch check',
    postWatch: lang === 'uk' ? 'Після перегляду' : lang === 'ru' ? 'После просмотра' : 'Post-watch speaking',
    keyLines: lang === 'uk' ? 'Ключові репліки (озвучка)' : lang === 'ru' ? 'Ключевые реплики (озвучка)' : 'Key lines (audio)',
    vocab: lang === 'uk' ? 'Лексика уроку' : lang === 'ru' ? 'Лексика урока' : 'Target vocabulary',
    subs: lang === 'uk' ? 'Субтитри' : lang === 'ru' ? 'Субтитры' : 'Subtitles',
    replay5: lang === 'uk' ? '−5 сек' : lang === 'ru' ? '−5 сек' : '−5s',
    done: lang === 'uk' ? 'Завершено' : lang === 'ru' ? 'Завершено' : 'Completed',
  };

  const handlePlayLine = async (line: string) => {
    stopSpeaking();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    try {
      const tts = await synthesizeServerSpeech({
        text: line,
        accent: spec.accent,
        linkedEntityType: 'video_line',
        linkedEntityId: spec.id,
      });
      const el = new Audio(tts.streamUrl);
      el.playbackRate = Math.min(1.3, Math.max(0.75, speed));
      audioRef.current = el;
      await el.play();
    } catch {
      speakEnglish(line, spec.accent, Math.min(1.15, speed));
    }
  };

  const handlePick = (oi: number) => {
    if (picked !== null) return;
    setPicked(oi);
    const isRight = oi === spec.whileWatchCheck.correctIndex;
    if (isRight) {
      triggerHaptic('success');
      setCompleted(true);
      void recordLearningEvent({
        eventType: 'video_spec_practiced',
        entityId: spec.id,
        cefr: spec.cefr,
        score: 100,
      }).catch(() => {});
      void saveVideoProgressApi(spec.id, {
        lastPositionSec: videoRef.current?.currentTime ?? resumeSec,
        completed: true,
        quizScore: 100,
      }).catch(() => {});
    } else {
      triggerHaptic('error');
      void recordUserError({
        sourceType: 'listening',
        sourceId: spec.id,
        cefr: spec.cefr,
        prompt: spec.whileWatchCheck.prompt[lang],
        userAnswer: spec.whileWatchCheck.options[oi] ?? '',
        correctAnswer: spec.whileWatchCheck.options[spec.whileWatchCheck.correctIndex] ?? '',
        explanation: spec.whileWatchCheck.explanation[lang],
      }).catch(() => {});
      void saveVideoProgressApi(spec.id, {
        lastPositionSec: videoRef.current?.currentTime ?? resumeSec,
        completed: false,
        quizScore: 0,
      }).catch(() => {});
    }
  };

  const handleSave = (item: MediaGlossaryItem) => {
    const exists = entries.some((e) => e.english.toLowerCase() === item.word.toLowerCase());
    if (!exists) {
      const band: CefrLevel = spec.cefr === 'A0' ? 'A1' : spec.cefr;
      saveEntry({
        english: item.word,
        translationRu: item.translationRu,
        translationUk: item.translationUk,
        ipa: item.ipa,
        kind: item.word.includes(' ') ? 'collocation' : 'word',
        pos: 'other',
        cefr: band,
        exampleEn: spec.keyLines[0] ?? '',
        source: 'user',
      });
    }
    setSavedWords((prev) => new Set(prev).add(item.word.toLowerCase()));
    triggerHaptic('success');
  };

  const handleVideoLoaded = () => {
    if (videoRef.current && resumeSec > 1 && resumeSec < (videoRef.current.duration || Infinity)) {
      videoRef.current.currentTime = resumeSec;
    }
    if (videoRef.current && videoRef.current.textTracks.length > 0) {
      videoRef.current.textTracks[0].mode = showSubs ? 'showing' : 'hidden';
    }
  };

  const handleToggleSubs = () => {
    const next = !showSubs;
    setShowSubs(next);
    if (videoRef.current && videoRef.current.textTracks.length > 0) {
      videoRef.current.textTracks[0].mode = next ? 'showing' : 'hidden';
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-md">
      <div className="w-full max-w-[402px] h-[92dvh] rounded-t-[32px] bg-[var(--canvas-base)] border-t border-x border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        <header className="px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="min-w-0">
            <span className={`text-[10.5px] font-bold uppercase ${isPlayable ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'}`}>
              {spec.cefr === 'A0' ? 'Pre-A1' : spec.cefr} · {spec.type.replace('_', ' ')} ·{' '}
              {spec.accent === 'en-GB' ? 'UK' : 'US'}
            </span>
            <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)] leading-tight flex items-center gap-1.5">
              <span className="truncate">{spec.title[lang]}</span>
              {completed && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
            </h2>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={lang === 'uk' ? 'Закрити' : lang === 'ru' ? 'Закрыть' : 'Close'}
            onClick={() => {
              if (videoRef.current) {
                void saveVideoProgressApi(spec.id, {
                  lastPositionSec: videoRef.current.currentTime,
                  completed,
                }).catch(() => {});
              }
              stopSpeaking();
              setIslandMedia(null);
              onClose();
            }}
            className="h-9 w-9 rounded-full p-0 shrink-0"
          >
            <X className="w-4 h-4" />
          </LiquidButton>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {isPlayable ? (
            <div className="rounded-2xl overflow-hidden bg-black border border-[var(--glass-border)] flex flex-col shrink-0">
              {isYouTubeEmbed ? (
                <iframe
                  title={spec.title[lang]}
                  src={spec.streamUrl ?? undefined}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="w-full aspect-video bg-black border-0"
                />
              ) : (
                <video
                  ref={videoRef}
                  controls
                  playsInline
                  poster={spec.posterUrl ?? undefined}
                  src={spec.streamUrl ?? undefined}
                  onLoadedMetadata={handleVideoLoaded}
                  onPlay={() => {
                    setIslandMedia({ active: true, title: spec.title[lang], mode: 'video' });
                  }}
                onPause={() => {
                  setIslandMedia(null);
                  if (videoRef.current) {
                    void saveVideoProgressApi(spec.id, {
                      lastPositionSec: videoRef.current.currentTime,
                      completed,
                    }).catch(() => {});
                  }
                }}
                onEnded={() => {
                  setIslandMedia(null);
                  setCompleted(true);
                  emitIslandPulse({
                    kind: 'lesson',
                    title: spec.title[lang],
                    badge: '✓ Видео',
                    accent: 'emerald',
                    durationMs: 3600,
                  });
                  void saveVideoProgressApi(spec.id, {
                    lastPositionSec: spec.durationSec,
                    completed: true,
                  }).catch(() => {});
                  void recordLearningEvent({
                    eventType: 'video_spec_practiced',
                    entityId: spec.id,
                    cefr: spec.cefr,
                    score: 100,
                  }).catch(() => {});
                }}
                className="w-full aspect-video bg-black"
              >
                {spec.subtitleUrl && (
                  <track kind="subtitles" src={spec.subtitleUrl} srcLang="en" label="English" default />
                )}
              </video>
              )}
              {!isYouTubeEmbed && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 text-white">
                <div className="flex items-center gap-1">
                  {VIDEO_SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`h-7 px-2 rounded-lg text-[10.5px] font-bold tabular-nums cursor-pointer ${
                        speed === s ? 'bg-[var(--accent-primary)] text-white' : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (videoRef.current) {
                        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - loopBackSec);
                      }
                    }}
                    className="h-7 px-2 rounded-lg bg-white/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.replay5}</span>
                  </button>
                  {spec.subtitleUrl && (
                    <button
                      type="button"
                      onClick={handleToggleSubs}
                      className={`h-7 px-2 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                        showSubs ? 'bg-emerald-500/80 text-white' : 'bg-white/10 text-white/75'
                      }`}
                    >
                      {t.subs}
                    </button>
                  )}
                </div>
              </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-amber-500/12 border border-amber-500/30 p-3.5 flex items-start gap-2.5 shrink-0">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[11.5px] font-bold text-amber-800 dark:text-amber-200">
                  {t.badgePending}
                </span>
                <p className="text-[11.5px] leading-snug text-amber-800/90 dark:text-amber-100/85">
                  {spec.integrationNote[lang]}
                </p>
              </div>
            </div>
          )}

          {isPlayable && (
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 px-1">
              <span>{t.badgeReady}</span>
              {completed && <span>{t.done}</span>}
            </div>
          )}

          <section className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5">
            <h3 className="text-[11px] font-bold uppercase text-[var(--accent-primary)] mb-1">
              {t.preWatch}
            </h3>
            <p className="text-[13px] text-[var(--ink-primary)] leading-snug">
              {spec.preWatchTask[lang]}
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2">
            <h3 className="text-[11px] font-bold uppercase text-[var(--accent-primary)]">
              {t.whileWatch}
            </h3>
            <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {spec.whileWatchCheck.prompt[lang]}
            </p>
            <div className="flex flex-col gap-1.5">
              {spec.whileWatchCheck.options.map((opt, oi) => {
                const isRight = oi === spec.whileWatchCheck.correctIndex;
                let cls = 'bg-white/60 dark:bg-slate-900/50 border-[var(--glass-border)] text-[var(--ink-primary)]';
                if (picked !== null && isRight) {
                  cls = 'bg-emerald-500/18 border-emerald-500/50 text-emerald-800 dark:text-emerald-200';
                } else if (picked === oi && !isRight) {
                  cls = 'bg-rose-500/18 border-rose-500/50 text-rose-800 dark:text-rose-200';
                }
                return (
                  <button
                    key={oi}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => handlePick(oi)}
                    className={`rounded-xl border px-3 py-2 text-left text-[12.5px] font-medium cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <p className="text-[12px] text-[var(--ink-secondary)]">
                {spec.whileWatchCheck.explanation[lang]}
              </p>
            )}
          </section>

          <section className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2">
            <h3 className="text-[11px] font-bold uppercase text-[var(--accent-primary)]">
              {t.keyLines}
            </h3>
            {spec.keyLines.map((line, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-[var(--ink-primary)]">{line}</span>
                <button
                  type="button"
                  onClick={() => void handlePlayLine(line)}
                  className="h-8 w-8 rounded-full bg-[var(--accent-soft)] inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                </button>
              </div>
            ))}
          </section>

          <section className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5">
            <h3 className="text-[11px] font-bold uppercase text-[var(--accent-primary)] mb-1">
              {t.postWatch}
            </h3>
            <p className="text-[13px] text-[var(--ink-primary)] leading-snug">
              {spec.postWatchPrompt[lang]}
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">{t.vocab}</h3>
            {spec.vocab.map((w) => (
              <div
                key={w.word}
                className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3 py-2 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[13px] font-bold text-[var(--ink-primary)]">{w.word}</span>{' '}
                  <span className="text-[11px] font-mono text-[var(--ink-muted)]">{w.ipa}</span>
                  <div className="text-[12px] text-[var(--ink-secondary)]">
                    {lang === 'uk' ? w.translationUk : w.translationRu}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSave(w)}
                  className="h-8 w-8 rounded-full border border-[var(--glass-border)] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  {savedWords.has(w.word.toLowerCase()) ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <BookmarkPlus className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                  )}
                </button>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}
