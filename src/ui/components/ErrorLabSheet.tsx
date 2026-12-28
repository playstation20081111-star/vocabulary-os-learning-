import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Loader2, MessageSquare, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { fetchUserErrors, resolveUserError } from '../../app/ecosystemApi';
import type { UserErrorRecord } from '../../contracts/ecosystem';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface ErrorLabSheetProps {
  open: boolean;
  onClose: () => void;
  onAskAiTutor?: () => void;
  onChanged?: () => void;
}

export function ErrorLabSheet({
  open,
  onClose,
  onAskAiTutor,
  onChanged,
}: ErrorLabSheetProps) {
  const { preferences } = useAuth();
  const lang = preferences.uiLanguage;

  const [filter, setFilter] = useState<'open' | 'resolved'>('open');
  const [items, setItems] = useState<UserErrorRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async (target: 'open' | 'resolved') => {
    setLoading(true);
    try {
      const { items: rows } = await fetchUserErrors(target === 'resolved');
      setItems(rows);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void load(filter);
  }, [open, filter]);

  if (!open) return null;

  const t = {
    title: lang === 'uk' ? 'Лабораторія помилок' : lang === 'ru' ? 'Лаборатория ошибок' : 'Error Lab',
    sub:
      lang === 'uk'
        ? 'Помилки з читання, аудіювання та тестів зберігаються тут'
        : lang === 'ru'
        ? 'Ошибки из чтения, аудирования и тестов сохраняются здесь'
        : 'Mistakes from reading, listening, and quizzes collect here',
    openTab: lang === 'uk' ? 'Активні' : lang === 'ru' ? 'Активные' : 'Active',
    resolvedTab: lang === 'uk' ? 'Виправлені' : lang === 'ru' ? 'Исправленные' : 'Resolved',
    empty:
      lang === 'uk'
        ? 'Поки немає записів у цій категорії'
        : lang === 'ru'
        ? 'Пока нет записей в этой категории'
        : 'Nothing in this list yet',
    yourAnswer: lang === 'uk' ? 'Ваша відповідь' : lang === 'ru' ? 'Ваш ответ' : 'Your answer',
    correct: lang === 'uk' ? 'Правильно' : lang === 'ru' ? 'Правильно' : 'Correct',
    markFixed: lang === 'uk' ? 'Виправлено' : lang === 'ru' ? 'Разобрал(а)' : 'Mark mastered',
    askAi: lang === 'uk' ? 'Розібрати з AI-вчителем' : lang === 'ru' ? 'Разобрать с AI-учителем' : 'Review with AI Tutor',
  };

  const handleResolve = async (id: string) => {
    setBusyId(id);
    try {
      await resolveUserError(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      onChanged?.();
      triggerHaptic('success');
    } finally {
      setBusyId(null);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-md">
      <div className="w-full max-w-[402px] h-[88dvh] rounded-t-[32px] bg-[var(--canvas-base)] border-t border-x border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        <header className="px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-[18px] font-bold text-[var(--ink-primary)]">{t.title}</h2>
            <p className="text-[11.5px] text-[var(--ink-muted)]">{t.sub}</p>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={onClose}
            className="h-9 w-9 rounded-full p-0 shrink-0"
          >
            <X className="w-4 h-4" />
          </LiquidButton>
        </header>

        <div className="px-4 pt-2.5 pb-1 flex flex-col gap-2 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)]">
            {(['open', 'resolved'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setFilter(k);
                  triggerHaptic('selection');
                }}
                className={`h-8 rounded-xl text-[12px] font-bold cursor-pointer ${
                  filter === k ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--ink-muted)]'
                }`}
              >
                {k === 'open' ? t.openTab : t.resolvedTab}
              </button>
            ))}
          </div>
          {onAskAiTutor && (
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => {
                onClose();
                onAskAiTutor();
              }}
              className="h-9 rounded-xl text-[12px] font-semibold"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{t.askAi}</span>
            </LiquidButton>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-2 text-[var(--ink-muted)]">
              <Sparkles className="w-7 h-7 opacity-40" />
              <span className="text-[13px] font-medium">{t.empty}</span>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">
                  <span>
                    {item.cefr === 'A0' ? 'Pre-A1' : item.cefr} · {item.sourceType}
                  </span>
                  <span className="tabular-nums">×{item.attempts}</span>
                </div>
                <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                  {item.prompt}
                </p>
                <div className="flex flex-col gap-1 text-[12px]">
                  <span className="text-rose-600 dark:text-rose-300">
                    ✗ {t.yourAnswer}: {item.userAnswer || '—'}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    ✓ {t.correct}: {item.correctAnswer}
                  </span>
                </div>
                {item.explanation && (
                  <p className="text-[11.5px] text-[var(--ink-secondary)] leading-snug">
                    {item.explanation}
                  </p>
                )}
                {!item.resolved && (
                  <LiquidButton
                    variant="primary"
                    haptic="light"
                    disabled={busyId === item.id}
                    onClick={() => void handleResolve(item.id)}
                    className="h-9 rounded-xl text-[12px] font-bold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t.markFixed}</span>
                  </LiquidButton>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
