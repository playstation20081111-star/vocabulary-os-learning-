import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Loader2, PenTool, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { evaluateWriting } from '../../app/ecosystemApi';
import { useProgress } from '../../app/ProgressContext';
import type { WritingEvaluationResult } from '../../contracts/ecosystem';
import type { CurriculumLevel } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface WritingCoachSheetProps {
  open: boolean;
  onClose: () => void;
}

const PROMPTS: Array<{
  key: string;
  label: { ru: string; uk: string; en: string };
  prompt: { ru: string; uk: string; en: string };
}> = [
  {
    key: 'email',
    label: { ru: 'Email', uk: 'Email', en: 'Email' },
    prompt: {
      ru: 'Напишите вежливое письмо коллеге с просьбой перенести встречу на четверг.',
      uk: 'Напишіть ввічливий лист колезі з проханням перенести зустріч на четвер.',
      en: 'Write a polite email asking a colleague to reschedule a meeting to Thursday.',
    },
  },
  {
    key: 'essay',
    label: { ru: 'Эссе', uk: 'Есе', en: 'Essay' },
    prompt: {
      ru: 'Стоит ли компаниям разрешать удалённую работу всем сотрудникам? (80–160 слов)',
      uk: 'Чи варто компаніям дозволяти віддалену роботу всім працівникам? (80–160 слів)',
      en: 'Should companies allow remote work for every role? Give two clear reasons.',
    },
  },
  {
    key: 'story',
    label: { ru: 'История', uk: 'Історія', en: 'Story' },
    prompt: {
      ru: 'Опишите случайную встречу, которая сделала ваш день лучше.',
      uk: 'Опишіть випадкову зустріч, яка зробила ваш день кращим.',
      en: 'Describe an unexpected moment with a stranger that brightened your day.',
    },
  },
  {
    key: 'business_memo',
    label: { ru: 'Бизнес', uk: 'Бізнес', en: 'Business' },
    prompt: {
      ru: 'Подведите итог спринта: что сделано, какой риск остался и каков следующий шаг.',
      uk: 'Підсумуйте спринт: що зроблено, який ризик лишився і який наступний крок.',
      en: 'Summarize a project update: progress, one risk, and the next milestone.',
    },
  },
  {
    key: 'argument',
    label: { ru: 'Мнение', uk: 'Думка', en: 'Argument' },
    prompt: {
      ru: 'Важнее ли учить живую разговорную речь или идеальную грамматику в начале?',
      uk: 'Чи важливіше вчити живу розмовну мову чи ідеальну граматику на початку?',
      en: 'Is spoken fluency more important than grammar accuracy in the first year?',
    },
  },
  {
    key: 'paragraph',
    label: { ru: 'Абзац', uk: 'Абзац', en: 'Paragraph' },
    prompt: {
      ru: 'Расскажите о привычке, которую вы хотите закрепить в следующем месяце.',
      uk: 'Розкажіть про звичку, яку хочете закріпити наступного місяця.',
      en: 'Describe one daily habit you want to build over the next thirty days.',
    },
  },
];

export function WritingCoachSheet({ open, onClose }: WritingCoachSheetProps) {
  const { preferences } = useAuth();
  const { profile } = useProgress();
  const lang = preferences.uiLanguage;
  const userCefr: CurriculumLevel = profile.onboarding?.currentLevel ?? 'B1';

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<WritingEvaluationResult | null>(null);

  if (!open) return null;

  const task = PROMPTS[selectedIdx];
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const t = {
    title: lang === 'uk' ? 'Тренажер письма' : lang === 'ru' ? 'Тренажёр письма' : 'Writing Coach',
    words: lang === 'uk' ? 'слів' : lang === 'ru' ? 'слов' : 'words',
    evaluate: lang === 'uk' ? 'Оцінити текст' : lang === 'ru' ? 'Оценить текст' : 'Evaluate writing',
    overall: lang === 'uk' ? 'Загальний бал' : lang === 'ru' ? 'Общий балл' : 'Overall score',
    corrected: lang === 'uk' ? 'Виправлений варіант' : lang === 'ru' ? 'Улучшенный вариант' : 'Improved version',
    issues: lang === 'uk' ? 'Ключові правки' : lang === 'ru' ? 'Ключевые правки' : 'Key fixes',
    needKey:
      lang === 'uk'
        ? 'Оцінювання потребує GEMINI_API_KEY на сервері. Імітація балів вимкнена.'
        : lang === 'ru'
        ? 'Проверка требует GEMINI_API_KEY на сервере. Имитация оценок отключена.'
        : 'Real rubric grading requires GEMINI_API_KEY on the server. Mock scores are disabled.',
    criteria: {
      grammar: lang === 'uk' ? 'Граматика' : lang === 'ru' ? 'Грамматика' : 'Grammar',
      vocabulary: lang === 'uk' ? 'Лексика' : lang === 'ru' ? 'Лексика' : 'Vocabulary',
      coherence: lang === 'uk' ? 'Логіка' : lang === 'ru' ? 'Логика' : 'Coherence',
      task: lang === 'uk' ? 'Завдання' : lang === 'ru' ? 'Задача' : 'Task',
      naturalness: lang === 'uk' ? 'Природність' : lang === 'ru' ? 'Естественность' : 'Naturalness',
    },
  };

  const handleEvaluate = async () => {
    if (text.trim().length < 10 || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const { evaluation } = await evaluateWriting({
        cefr: userCefr,
        taskType: task.key,
        prompt: task.prompt.en,
        text: text.trim(),
        uiLanguage: lang,
      });
      setResult(evaluation);
      triggerHaptic('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Evaluation failed.';
      setErrorMsg(msg.includes('GEMINI_API_KEY') ? t.needKey : msg);
      triggerHaptic('error');
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-md">
      <div className="w-full max-w-[402px] h-[92dvh] rounded-t-[32px] bg-[var(--canvas-base)] border-t border-x border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        <header className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)]">
              {t.title}
            </h2>
            <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
              {userCefr === 'A0' ? 'Pre-A1' : userCefr}
            </span>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label="Close"
            onClick={onClose}
            className="h-9 w-9 rounded-full p-0"
          >
            <X className="w-4 h-4" />
          </LiquidButton>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {/* Task chips */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {PROMPTS.map((p, idx) => (
              <button
                key={p.key}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  setResult(null);
                  setErrorMsg(null);
                }}
                className={`h-8 rounded-full px-3 text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                  selectedIdx === idx
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] border-[var(--glass-border)]'
                }`}
              >
                {p.label[lang]}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3.5">
            <p className="text-[13px] font-semibold text-[var(--ink-primary)] leading-snug">
              {task.prompt[lang]}
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <textarea
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write your English response here…"
              className="liquid-input w-full rounded-2xl p-3 text-[13.5px] leading-relaxed text-[var(--ink-primary)] resize-none"
            />
            <span className="text-right text-[11px] font-medium text-[var(--ink-muted)] tabular-nums">
              {wordCount} {t.words}
            </span>
          </div>

          <LiquidButton
            variant="primary"
            haptic="medium"
            disabled={busy || text.trim().length < 10}
            onClick={() => void handleEvaluate()}
            className="h-11 rounded-2xl text-[13.5px] font-bold"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.evaluate}</span>
          </LiquidButton>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-500/12 border border-rose-500/30 p-3 flex items-start gap-2 text-[12px] text-rose-700 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[15px] font-bold text-[var(--ink-primary)]">
                    {t.overall}
                  </span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-display text-[20px] font-bold text-[var(--accent-primary)]">
                      {result.overallScore}
                    </span>
                    <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                      ~{result.cefrEstimate}
                    </span>
                  </div>
                </div>

                {(['grammar', 'vocabulary', 'coherence', 'task', 'naturalness'] as const).map((k) => (
                  <div key={k} className="flex items-center gap-2.5">
                    <span className="w-24 text-[11.5px] font-medium text-[var(--ink-secondary)]">
                      {t.criteria[k]}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--divider-hairline)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)]"
                        style={{ width: `${result.scores[k]}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[11.5px] font-bold tabular-nums text-[var(--ink-primary)]">
                      {result.scores[k]}
                    </span>
                  </div>
                ))}

                <p className="pt-1 text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                  {result.feedback}
                </p>
              </div>

              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 flex flex-col gap-1">
                <span className="text-[10.5px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  {t.corrected}
                </span>
                <p className="text-[13px] leading-relaxed text-[var(--ink-primary)]">
                  {result.correctedText}
                </p>
              </div>

              {result.keyIssues.length > 0 && (
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3.5 flex flex-col gap-1.5">
                  <span className="text-[10.5px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    {t.issues}
                  </span>
                  {result.keyIssues.map((iss, i) => (
                    <div key={i} className="text-[12px] leading-snug">
                      <span className="line-through text-rose-600 dark:text-rose-300">{iss.original}</span>{' '}
                      →{' '}
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        {iss.improved}
                      </span>
                      <div className="text-[11px] text-[var(--ink-secondary)]">{iss.reason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
