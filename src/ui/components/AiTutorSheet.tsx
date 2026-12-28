import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import {
  clearAiConversation,
  fetchAiConversation,
  sendAiTutorMessage,
} from '../../app/ecosystemApi';
import { useProgress } from '../../app/ProgressContext';
import {
  isSpeechRecognitionSupported,
  speakEnglish,
  startListeningOnce,
  stopSpeaking,
} from '../../app/speech';
import type {
  AiTutorMessage,
  AiTutorMode,
  CorrectionIntensity,
} from '../../contracts/ecosystem';
import type { CurriculumLevel } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface AiTutorSheetProps {
  open: boolean;
  initialMode?: AiTutorMode;
  onClose: () => void;
}

const TUTOR_MODES: Array<{
  key: AiTutorMode;
  label: { ru: string; uk: string; en: string };
}> = [
  { key: 'personal_teacher', label: { ru: 'Мой учитель', uk: 'Мій вчитель', en: 'Personal' } },
  { key: 'grammar_tutor', label: { ru: 'Грамматика', uk: 'Граматика', en: 'Grammar' } },
  { key: 'vocabulary_tutor', label: { ru: 'Словарь', uk: 'Словник', en: 'Vocab' } },
  { key: 'speaking_partner', label: { ru: 'Собеседник', uk: 'Співрозмовник', en: 'Speaking' } },
  { key: 'writing_coach', label: { ru: 'Письмо', uk: 'Письмо', en: 'Writing' } },
  { key: 'pronunciation_coach', label: { ru: 'Фонетика', uk: 'Фонетика', en: 'Pronunciation' } },
  { key: 'reading_assistant', label: { ru: 'Чтение', uk: 'Читання', en: 'Reading' } },
  { key: 'listening_coach', label: { ru: 'Аудирование', uk: 'Аудіювання', en: 'Listening' } },
  { key: 'exam_trainer', label: { ru: 'Экзамены', uk: 'Іспити', en: 'Exam prep' } },
  { key: 'free_conversation', label: { ru: 'Свободный чат', uk: 'Вільний чат', en: 'Free chat' } },
];

const INTENSITIES: Array<{
  key: CorrectionIntensity;
  label: { ru: string; uk: string; en: string };
}> = [
  { key: 'gentle', label: { ru: 'Мягко', uk: 'М’яко', en: 'Gentle' } },
  { key: 'balanced', label: { ru: 'Баланс', uk: 'Баланс', en: 'Balanced' } },
  { key: 'strict', label: { ru: 'Строго', uk: 'Суворо', en: 'Strict' } },
];

export function AiTutorSheet({
  open,
  initialMode = 'personal_teacher',
  onClose,
}: AiTutorSheetProps) {
  const { preferences } = useAuth();
  const { profile } = useProgress();
  const lang = preferences.uiLanguage;
  const userCefr: CurriculumLevel = profile.onboarding?.currentLevel ?? 'B1';

  const [mode, setMode] = useState<AiTutorMode>(initialMode);
  const [intensity, setIntensity] = useState<CorrectionIntensity>('balanced');
  const [messages, setMessages] = useState<AiTutorMessage[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const stopRecRef = useRef<(() => void) | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      stopRecRef.current?.();
      return;
    }
    let active = true;
    setLoadingHistory(true);
    setErrorMsg(null);
    setFollowUps([]);
    fetchAiConversation(mode)
      .then(({ messages: rows }) => {
        if (active) setMessages(rows);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [open, mode]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  if (!open) return null;

  const t = {
    title: lang === 'uk' ? 'AI-вчитель' : lang === 'ru' ? 'AI-учитель' : 'AI Teacher',
    placeholder:
      lang === 'uk'
        ? 'Напишіть або запитайте…'
        : lang === 'ru'
        ? 'Напишите или спросите…'
        : 'Message or question…',
    empty:
      lang === 'uk'
        ? 'Оберіть режим вище та надішліть перше повідомлення. Історія зберігається в базі.'
        : lang === 'ru'
        ? 'Выберите режим выше и отправьте первое сообщение. История сохраняется в базе.'
        : 'Pick a mode above and send your first message. History is saved in SQLite.',
    clear: lang === 'uk' ? 'Очистити' : lang === 'ru' ? 'Очистить' : 'Clear',
    corrections: lang === 'uk' ? 'Розбір помилок' : lang === 'ru' ? 'Разбор ошибок' : 'Corrections',
    tips: lang === 'uk' ? 'Поради' : lang === 'ru' ? 'Советы' : 'Tips',
    needKeyHint:
      lang === 'uk'
        ? 'Реальний AI-вчитель потребує GEMINI_API_KEY у налаштуваннях сервера. Імітація відповідей вимкнена.'
        : lang === 'ru'
        ? 'Живой AI-учитель требует GEMINI_API_KEY в настройках сервера. Имитация ответов отключена.'
        : 'Live AI Tutor requires GEMINI_API_KEY on the server. Fake fallback replies are disabled.',
  };

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text || sending) return;
    setSending(true);
    setErrorMsg(null);
    if (!textOverride) setDraft('');
    try {
      const { userMsg, assistantMsg, reply } = await sendAiTutorMessage({
        mode,
        cefr: userCefr,
        intensity,
        uiLanguage: lang,
        message: text,
      });
      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setFollowUps(reply.suggestedFollowUps);
      triggerHaptic('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Request failed';
      setErrorMsg(message.includes('GEMINI_API_KEY') ? t.needKeyHint : message);
      if (!textOverride) setDraft(text);
      triggerHaptic('error');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    await clearAiConversation(mode).catch(() => {});
    setMessages([]);
    setFollowUps([]);
    triggerHaptic('light');
  };

  const handleToggleMic = () => {
    if (listening) {
      stopRecRef.current?.();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setErrorMsg('Voice input is not supported in this browser.');
      return;
    }
    setListening(true);
    stopRecRef.current = startListeningOnce(preferences.accent, {
      onResult: (transcript) => {
        setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: () => setListening(false),
      onEnd: () => setListening(false),
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-md">
      <div className="w-full max-w-[402px] h-[93dvh] rounded-t-[32px] bg-[var(--canvas-base)] border-t border-x border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)]">
                {t.title}
              </h2>
              <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
                {userCefr === 'A0' ? 'Pre-A1' : userCefr}
              </span>
            </div>
            <span className="text-[11px] text-[var(--ink-muted)]">10 modes · SQLite history</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                aria-label={t.clear}
                onClick={() => void handleClear()}
                className="h-9 w-9 rounded-full bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] inline-flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              </button>
            )}
            <LiquidButton
              variant="glass"
              haptic="light"
              aria-label="Close"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="h-9 w-9 rounded-full p-0"
            >
              <X className="w-4 h-4" />
            </LiquidButton>
          </div>
        </header>

        {/* 10 Mode Selector Strip */}
        <div className="px-3 pt-2 pb-1 flex items-center gap-1 overflow-x-auto shrink-0">
          {TUTOR_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => {
                setMode(m.key);
                triggerHaptic('selection');
              }}
              className={`h-8 rounded-full px-3 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                mode === m.key
                  ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                  : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] border-[var(--glass-border)]'
              }`}
            >
              {m.label[lang]}
            </button>
          ))}
        </div>

        {/* Correction Intensity */}
        <div className="px-4 py-1.5 flex items-center justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <span className="text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">
            {t.corrections}
          </span>
          <div className="flex items-center gap-1">
            {INTENSITIES.map((it) => (
              <button
                key={it.key}
                type="button"
                onClick={() => setIntensity(it.key)}
                className={`h-6 rounded-lg px-2 text-[10.5px] font-bold cursor-pointer ${
                  intensity === it.key
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                    : 'text-[var(--ink-muted)] bg-[var(--glass-bg-subtle)]'
                }`}
              >
                {it.label[lang]}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {loadingHistory ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-8 px-4 text-center flex flex-col items-center gap-2 text-[var(--ink-muted)]">
              <Sparkles className="w-7 h-7 opacity-40" />
              <p className="text-[12.5px] leading-relaxed">{t.empty}</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-1.5 max-w-[90%] ${
                  msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-primary)] text-white rounded-br-md'
                      : 'bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] text-[var(--ink-primary)] rounded-bl-md'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakEnglish(msg.content, preferences.accent, 0.94)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--accent-primary)] cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Listen</span>
                    </button>
                  )}
                </div>

                {msg.corrections && msg.corrections.length > 0 && (
                  <div className="w-full rounded-xl bg-amber-500/10 border border-amber-500/25 p-2.5 flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                      {t.corrections}
                    </span>
                    {msg.corrections.map((c, idx) => (
                      <div key={idx} className="text-[11.5px] leading-snug">
                        <span className="line-through text-rose-600 dark:text-rose-300">
                          {c.original}
                        </span>{' '}
                        →{' '}
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          {c.improved}
                        </span>
                        <div className="text-[11px] text-[var(--ink-secondary)]">{c.reason}</div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.tips && msg.tips.length > 0 && (
                  <div className="w-full rounded-xl bg-blue-500/8 border border-blue-500/20 p-2.5 flex flex-col gap-0.5">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">
                      {t.tips}
                    </span>
                    {msg.tips.map((tip, idx) => (
                      <span key={idx} className="text-[11.5px] text-[var(--ink-secondary)]">
                        • {tip}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="self-start rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3.5 py-2.5 inline-flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>…</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-500/12 border border-rose-500/30 p-3 flex items-start gap-2 text-[12px] text-rose-700 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {followUps.length > 0 && !sending && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {followUps.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => void handleSend(f)}
                  className="rounded-full bg-[var(--accent-soft)] border border-[var(--accent-primary)]/25 px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary)] cursor-pointer text-left"
                >
                  {f}
                </button>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <footer className="px-3 py-2.5 border-t border-[var(--divider-hairline)] flex items-end gap-2 shrink-0 bg-[var(--canvas-base)]">
          <button
            type="button"
            aria-label="Voice input"
            onClick={handleToggleMic}
            className={`h-10 w-10 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer border ${
              listening
                ? 'bg-rose-500 text-white border-rose-500'
                : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] border-[var(--glass-border)]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <textarea
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={t.placeholder}
            className="liquid-input flex-1 max-h-24 min-h-10 rounded-2xl px-3.5 py-2.5 text-[13px] text-[var(--ink-primary)] resize-none"
          />
          <LiquidButton
            variant="primary"
            haptic="light"
            disabled={sending || !draft.trim()}
            onClick={() => void handleSend()}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <Send className="w-4 h-4" />
          </LiquidButton>
        </footer>
      </div>
    </div>,
    document.body
  );
}
