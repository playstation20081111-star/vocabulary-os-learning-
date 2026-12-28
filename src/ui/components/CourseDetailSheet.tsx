import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Film,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import type { CourseDetailResponse } from '../../app/ecosystemApi';
import type {
  GrammarTopicRecord,
  LessonSummaryRecord,
  LexiconCategory,
} from '../../contracts/ecosystem';
import type { InteractiveStory } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { EXAM_VARIANTS } from '../../data/exams';
import { INTERACTIVE_STORIES } from '../../data/stories';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

const LEXICON_CATEGORY_LABELS: Record<LexiconCategory, { ru: string; uk: string; en: string }> = {
  phrasal_verbs: { ru: 'Фразовые глаголы', uk: 'Фразові дієслова', en: 'Phrasal Verbs' },
  collocations: { ru: 'Коллокации', uk: 'Колокації', en: 'Collocations' },
  idioms: { ru: 'Идиомы', uk: 'Ідіоми', en: 'Idioms' },
  slang: { ru: 'Сленг', uk: 'Сленг', en: 'Slang' },
  expressions: { ru: 'Выражения', uk: 'Вирази', en: 'Expressions' },
  academic: { ru: 'Академическая', uk: 'Академічна', en: 'Academic' },
  business: { ru: 'Бизнес', uk: 'Бізнес', en: 'Business' },
  everyday: { ru: 'На каждый день', uk: 'На щодень', en: 'Everyday' },
  irregular_verbs: { ru: 'Неправильные гл.', uk: 'Неправильні дієсл.', en: 'Irregular Verbs' },
  confusing_words: { ru: 'Частая путаница', uk: 'Часта плутанина', en: 'Confusing Words' },
  synonyms: { ru: 'Синонимы', uk: 'Синоніми', en: 'Synonyms' },
};

interface CourseDetailSheetProps {
  detail: CourseDetailResponse | null;
  loading: boolean;
  onClose: () => void;
  onOpenLesson: (lesson: LessonSummaryRecord) => void;
  onOpenGrammar: (topic: GrammarTopicRecord) => void;
  onOpenStory: (story: InteractiveStory) => void;
  onNavigateExams?: () => void;
  onNavigateLibrary?: () => void;
}

export function CourseDetailSheet({
  detail,
  loading,
  onClose,
  onOpenLesson,
  onOpenGrammar,
  onOpenStory,
  onNavigateExams,
  onNavigateLibrary,
}: CourseDetailSheetProps) {
  const { preferences } = useAuth();
  const lang = preferences.uiLanguage;
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  if (!detail && !loading) return null;

  const t = {
    loading: lang === 'uk' ? 'Завантаження курсу…' : lang === 'ru' ? 'Загрузка курса…' : 'Loading course…',
    hours: lang === 'uk' ? 'год' : lang === 'ru' ? 'ч' : 'hrs',
    modules: lang === 'uk' ? 'Модулі курсу' : lang === 'ru' ? 'Модули курса' : 'Course Modules',
    grammar: lang === 'uk' ? 'Граматична база' : lang === 'ru' ? 'Грамматическая база' : 'Grammar Topics',
    vocab: lang === 'uk' ? 'Лексичні бази' : lang === 'ru' ? 'Лексические базы' : 'Lexical Bases',
    stories: lang === 'uk' ? 'Відео-епізоди' : lang === 'ru' ? 'Сцены и диалоги' : 'Dialogue Episodes',
    exams: lang === 'uk' ? 'Повʼязані іспити' : lang === 'ru' ? 'Связанные экзамены' : 'Linked Exams',
    open: lang === 'uk' ? 'Відкрити' : lang === 'ru' ? 'Открыть' : 'Open',
    openExams: lang === 'uk' ? 'До іспитів' : lang === 'ru' ? 'К экзаменам' : 'Go to Exams',
    openDict: lang === 'uk' ? 'У словник' : lang === 'ru' ? 'В словарь' : 'Open Library',
    ready: lang === 'uk' ? 'Готовий' : lang === 'ru' ? 'Готов' : 'Ready',
    aiBuild: lang === 'uk' ? 'Створити' : lang === 'ru' ? 'Создать' : 'Build',
  };

  const course = detail?.course;
  const linkedStories = course
    ? INTERACTIVE_STORIES.filter((s) => course.storyIds.includes(s.id))
    : [];
  const linkedExams = course
    ? EXAM_VARIANTS.filter((e) => course.examIds.includes(e.id))
    : [];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[10px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[92dvh] rounded-[32px] p-5 flex flex-col gap-3.5 overflow-y-auto overscroll-contain bg-white/96 dark:bg-[#131d2f]/96 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        {loading || !course ? (
          <div className="py-12 text-center text-[14px] text-[var(--ink-muted)]">{t.loading}</div>
        ) : (
          <>
            {/* Course Hero */}
            <div
              className={`rounded-[24px] bg-gradient-to-br ${course.accentGradient} border border-[var(--glass-border)] p-4 flex items-start justify-between gap-2`}
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-[var(--accent-primary)] tabular-nums">
                  <span>
                    {course.cefrFrom === 'A0' ? 'Pre-A1' : course.cefrFrom} → {course.cefrTo}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)]">
                    <Clock className="w-3 h-3" />
                    {course.estimatedHours} {t.hours}
                  </span>
                </div>
                <h2 className="font-display text-[20px] font-bold leading-snug text-[var(--ink-primary)]">
                  {course.title[lang]}
                </h2>
                <p className="text-[12.5px] leading-snug text-[var(--ink-secondary)]">
                  {course.subtitle[lang]}
                </p>
              </div>
              <LiquidButton
                variant="glass"
                haptic="light"
                aria-label="Close"
                onClick={onClose}
                className="h-9 w-9 rounded-full p-0 shrink-0"
              >
                <X className="w-[17px] h-[17px]" strokeWidth={2} />
              </LiquidButton>
            </div>

            {/* Linked Modules */}
            <section className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase text-[var(--ink-muted)] px-1">
                <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                {t.modules} ({detail.modules.length})
              </span>
              <ul className="flex flex-col gap-2">
                {detail.modules.map((mod) => {
                  const open = expandedModuleId === mod.id;
                  return (
                    <li
                      key={mod.id}
                      className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedModuleId(open ? null : mod.id);
                          triggerHaptic('selection');
                        }}
                        className="w-full p-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-[10.5px] font-bold uppercase text-[var(--accent-primary)] tabular-nums">
                            {mod.levelCode === 'A0' ? 'Pre-A1' : mod.levelCode} · M{mod.moduleNumber} · {mod.lessons.length}
                          </span>
                          <span className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                            {mod.title[lang]}
                          </span>
                        </div>
                        {open ? (
                          <ChevronUp className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                        )}
                      </button>
                      {open && (
                        <ul className="px-2.5 pb-2.5 flex flex-col gap-1.5 border-t border-[var(--divider-hairline)] pt-2">
                          {mod.lessons.map((lesson) => {
                            const ready = lesson.status === 'authored' || lesson.status === 'generated';
                            return (
                              <li key={lesson.id}>
                                <button
                                  type="button"
                                  onClick={() => onOpenLesson(lesson)}
                                  className="w-full rounded-xl bg-white/75 dark:bg-slate-900/60 border border-[var(--divider-hairline)] px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer active:scale-[0.99]"
                                >
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
                                      {lesson.lessonNumber}. {lesson.title[lang]}
                                    </span>
                                    <span className="text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                                      {lesson.archetype} · {lesson.estimatedMinutes} min
                                    </span>
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold shrink-0 ${
                                      ready
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                    }`}
                                  >
                                    {ready ? <Play className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                                    {ready ? t.ready : t.aiBuild}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Linked Grammar Topics */}
            {detail.grammarTopics.length > 0 && (
              <section className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase text-[var(--ink-muted)] px-1">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                  {t.grammar} ({detail.grammarTopics.length})
                </span>
                <div className="flex flex-col gap-1.5">
                  {detail.grammarTopics.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onOpenGrammar(g)}
                      className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10.5px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                          {g.cefr === 'A0' ? 'Pre-A1' : g.cefr}
                        </span>
                        <span className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                          {g.title[lang]}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--accent-primary)] shrink-0">
                        {t.open} →
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Linked Lexical Categories */}
            {course.vocabCategories.length > 0 && (
              <section className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12px] font-bold uppercase text-[var(--ink-muted)]">
                    {t.vocab}
                  </span>
                  {onNavigateLibrary && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateLibrary();
                      }}
                      className="text-[11.5px] font-semibold text-[var(--accent-primary)] cursor-pointer"
                    >
                      {t.openDict} →
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {course.vocabCategories.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink-secondary)]"
                    >
                      {LEXICON_CATEGORY_LABELS[cat][lang]}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Linked Dialogue Episodes */}
            {linkedStories.length > 0 && (
              <section className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase text-[var(--ink-muted)] px-1">
                  <Film className="w-3.5 h-3.5 text-rose-500" />
                  {t.stories}
                </span>
                {linkedStories.map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStory(story);
                    }}
                    className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-[10.5px] font-bold uppercase text-rose-600 dark:text-rose-300">
                        {story.level} · {story.sceneBadge[lang]}
                      </span>
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                        {story.title[lang]}
                      </span>
                    </div>
                    <Play className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  </button>
                ))}
              </section>
            )}

            {/* Linked Exams */}
            {linkedExams.length > 0 && (
              <section className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase text-[var(--ink-muted)]">
                    <GraduationCap className="w-3.5 h-3.5 text-amber-500" />
                    {t.exams} ({linkedExams.length})
                  </span>
                  {onNavigateExams && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateExams();
                      }}
                      className="text-[11.5px] font-semibold text-[var(--accent-primary)] cursor-pointer"
                    >
                      {t.openExams} →
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {linkedExams.map((ex) => (
                    <span
                      key={ex.id}
                      className="rounded-xl bg-amber-500/12 border border-amber-500/25 px-2.5 py-1 text-[11.5px] font-semibold text-amber-800 dark:text-amber-200"
                    >
                      {ex.title[lang]}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
