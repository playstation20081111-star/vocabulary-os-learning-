import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Cpu,
  Film,
  Flame,
  Globe,
  GraduationCap,
  Headphones,
  Home,
  Layers,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Mic,
  PenTool,
  Plane,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import {
  fetchEcosystemCourseDetail,
  fetchEcosystemCourses,
  fetchEcosystemLesson,
  fetchEcosystemLevels,
  fetchEcosystemModules,
  fetchEcosystemOverview,
  fetchGrammarTopics,
  fetchListeningMaterials,
  fetchReadingMaterials,
  fetchVideoSpecs,
  generateEcosystemLesson,
  type CourseDetailResponse,
} from '../../app/ecosystemApi';
import { useAuth } from '../../app/AuthContext';
import { useProgress } from '../../app/ProgressContext';
import { useVocabulary } from '../../app/VocabularyContext';
import type {
  AiTutorMode,
  CourseCategory,
  CourseRecord,
  EcosystemLessonArchetype,
  EcosystemOverview,
  FullLessonRecord,
  GrammarTopicRecord,
  LessonSummaryRecord,
  LevelRecord,
  ListeningMaterialRecord,
  ModuleRecord,
  ReadingMaterialRecord,
  VideoLessonSpec,
} from '../../contracts/ecosystem';
import type {
  CurriculumLevel,
  CurriculumUnit,
  InteractiveStory,
  VocabEntry,
} from '../../contracts/models';
import { INTERACTIVE_STORIES } from '../../data/stories';
import { triggerHaptic } from '../../utils/haptics';
import { getCefrBandForCurriculum } from '../../utils/lesson-engine';
import { computeXpAndLevel } from '../../utils/lesson-helpers';
import { AiTutorSheet } from '../components/AiTutorSheet';
import { CourseDetailSheet } from '../components/CourseDetailSheet';
import { ErrorLabSheet } from '../components/ErrorLabSheet';
import { GrammarTopicSheet } from '../components/GrammarTopicSheet';
import { LessonRunner } from '../components/LessonRunner';
import { LiquidButton } from '../components/LiquidButton';
import { ListeningPlayerSheet } from '../components/ListeningPlayerSheet';
import { ReadingPlayerSheet } from '../components/ReadingPlayerSheet';
import { StoryPlayer } from '../components/StoryPlayer';
import { VideoSpecSheet } from '../components/VideoSpecSheet';
import { WritingCoachSheet } from '../components/WritingCoachSheet';
import { useI18n } from '../i18n';
import { FEATURE_COPY } from '../i18n/feature-copy';

interface StudyScreenProps {
  onBack?: () => void;
  onOpenSwitcher: () => void;
  onNavigate?: (route: 'library' | 'exams') => void;
  autoStartReview?: boolean;
}

function pluralCourses(count: number, lang: 'ru' | 'uk' | 'en'): string {
  if (lang === 'en') return count === 1 ? 'course' : 'courses';
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (lang === 'uk') {
    if (mod10 === 1 && mod100 !== 11) return 'курс';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'курси';
    return 'курсів';
  }
  if (mod10 === 1 && mod100 !== 11) return 'курс';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'курса';
  return 'курсов';
}

function pluralReady(count: number, lang: 'ru' | 'uk' | 'en'): string {
  if (lang === 'en') return 'ready';
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (lang === 'uk') {
    return mod10 === 1 && mod100 !== 11 ? 'готовий' : 'готові';
  }
  if (mod10 === 1 && mod100 !== 11) return 'готов';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'готовы';
  return 'готово';
}

type StudyTab = 'path' | 'courses' | 'grammar' | 'reading' | 'listening' | 'video' | 'stories';

const ARCHETYPE_META: Record<
  EcosystemLessonArchetype,
  {
    icon: typeof Sparkles;
    colorClass: string;
    label: { ru: string; uk: string; en: string };
  }
> = {
  grammar: {
    icon: Sparkles,
    colorClass: 'bg-blue-500/14 text-blue-700 dark:text-blue-200 border-blue-500/25',
    label: { ru: 'Грамматика', uk: 'Граматика', en: 'Grammar' },
  },
  listening: {
    icon: Headphones,
    colorClass: 'bg-cyan-500/14 text-cyan-700 dark:text-cyan-200 border-cyan-500/25',
    label: { ru: 'Аудирование', uk: 'Аудіювання', en: 'Listening' },
  },
  reading: {
    icon: BookOpen,
    colorClass: 'bg-violet-500/14 text-violet-700 dark:text-violet-200 border-violet-500/25',
    label: { ru: 'Чтение', uk: 'Читання', en: 'Reading' },
  },
  speaking: {
    icon: Mic,
    colorClass: 'bg-rose-500/14 text-rose-700 dark:text-rose-200 border-rose-500/25',
    label: { ru: 'Говорение', uk: 'Говоріння', en: 'Speaking' },
  },
  vocabulary: {
    icon: Layers,
    colorClass: 'bg-amber-500/14 text-amber-700 dark:text-amber-200 border-amber-500/25',
    label: { ru: 'Лексика', uk: 'Лексика', en: 'Vocab' },
  },
  practice: {
    icon: Target,
    colorClass: 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-200 border-emerald-500/25',
    label: { ru: 'Практика', uk: 'Практика', en: 'Practice' },
  },
  review: {
    icon: RotateCcw,
    colorClass: 'bg-indigo-500/14 text-indigo-700 dark:text-indigo-200 border-indigo-500/25',
    label: { ru: 'Повтор', uk: 'Повтор', en: 'Review' },
  },
  test: {
    icon: GraduationCap,
    colorClass: 'bg-orange-500/14 text-orange-700 dark:text-orange-200 border-orange-500/25',
    label: { ru: 'Тест', uk: 'Тест', en: 'Test' },
  },
};

const COURSE_CATEGORY_FILTERS: Array<{
  key: CourseCategory | 'all';
  label: { ru: string; uk: string; en: string };
}> = [
  { key: 'all', label: { ru: 'Все', uk: 'Усі', en: 'All' } },
  { key: 'core', label: { ru: 'Основа', uk: 'Основа', en: 'Core' } },
  { key: 'skills', label: { ru: 'Навыки', uk: 'Навички', en: 'Skills' } },
  { key: 'dialect', label: { ru: 'Акценты', uk: 'Акценти', en: 'Dialects' } },
  { key: 'career', label: { ru: 'Карьера', uk: "Кар'єра", en: 'Career' } },
  { key: 'life', label: { ru: 'Жизнь', uk: 'Життя', en: 'Life' } },
];

const LEVEL_CODES: CurriculumLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function renderCourseIcon(name: string) {
  const cls = 'w-5 h-5 text-[var(--accent-primary)]';
  switch (name) {
    case 'compass':
      return <Compass className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'home':
      return <Home className={cls} />;
    case 'mic':
      return <Mic className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'headphones':
      return <Headphones className={cls} />;
    case 'pen':
      return <PenTool className={cls} />;
    case 'briefcase':
      return <Briefcase className={cls} />;
    case 'graduation':
      return <GraduationCap className={cls} />;
    case 'plane':
      return <Plane className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
    case 'message':
      return <MessageCircle className={cls} />;
    case 'film':
      return <Film className={cls} />;
    default:
      return <BookOpenCheck className={cls} />;
  }
}

export function StudyScreen({
  onOpenSwitcher,
  onNavigate,
  autoStartReview,
}: StudyScreenProps) {
  const { preferences } = useAuth();
  const { profile, completedUnitIds, completedStoryIds, unitMastery, streakDays, xp } =
    useProgress();
  const { entries, dueCount } = useVocabulary();
  const { dict } = useI18n();
  const lang = preferences.uiLanguage;
  const copy = FEATURE_COPY[lang].study;

  const userLevel: CurriculumLevel = profile.onboarding?.currentLevel ?? 'A0';

  const [tab, setTab] = useState<StudyTab>('path');
  const [selectedLevel, setSelectedLevel] = useState<CurriculumLevel>(userLevel);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  // Live SQLite-backed ecosystem state
  const [overview, setOverview] = useState<EcosystemOverview | null>(null);
  const [levels, setLevels] = useState<LevelRecord[]>([]);
  const [modules, setModules] = useState<ModuleRecord[]>([]);
  const [modulesLoading, setModulesLoading] = useState(false);

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [courseFilter, setCourseFilter] = useState<CourseCategory | 'all'>('all');
  const [courseDetail, setCourseDetail] = useState<CourseDetailResponse | null>(null);
  const [courseDetailLoading, setCourseDetailLoading] = useState(false);

  const [grammarTopics, setGrammarTopics] = useState<GrammarTopicRecord[]>([]);
  const [grammarLevel, setGrammarLevel] = useState<CurriculumLevel | 'all'>('all');
  const [grammarSearch, setGrammarSearch] = useState('');
  const [activeGrammar, setActiveGrammar] = useState<GrammarTopicRecord | null>(null);

  // Phase 2 media & coaching state
  const [readingItems, setReadingItems] = useState<ReadingMaterialRecord[]>([]);
  const [readingLevel, setReadingLevel] = useState<CurriculumLevel | 'all'>('all');
  const [activeReading, setActiveReading] = useState<ReadingMaterialRecord | null>(null);

  const [listeningItems, setListeningItems] = useState<ListeningMaterialRecord[]>([]);
  const [listeningLevel, setListeningLevel] = useState<CurriculumLevel | 'all'>('all');
  const [listeningAccent, setListeningAccent] = useState<'all' | 'en-GB' | 'en-US'>('all');
  const [activeListening, setActiveListening] = useState<ListeningMaterialRecord | null>(null);

  const [videoSpecs, setVideoSpecs] = useState<VideoLessonSpec[]>([]);
  const [activeVideoSpec, setActiveVideoSpec] = useState<VideoLessonSpec | null>(null);

  const [aiTutorOpen, setAiTutorOpen] = useState(false);
  const [aiTutorMode, setAiTutorMode] = useState<AiTutorMode>('personal_teacher');
  const [writingOpen, setWritingOpen] = useState(false);
  const [errorLabOpen, setErrorLabOpen] = useState(false);

  const [activeUnit, setActiveUnit] = useState<CurriculumUnit | null>(null);
  const [activeFullLesson, setActiveFullLesson] = useState<FullLessonRecord | null>(null);
  const [lessonBusyId, setLessonBusyId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [activeStory, setActiveStory] = useState<InteractiveStory | null>(null);
  const [reviewWords, setReviewWords] = useState<VocabEntry[] | undefined>(() => {
    if (!autoStartReview) return undefined;
    const due = entries.filter((e) => e.status === 'review' || e.status === 'learning');
    return (due.length > 0 ? due : entries).slice(0, 8);
  });

  const xpInfo = computeXpAndLevel(xp);
  const masteredCount = useMemo(
    () => Object.values(unitMastery).filter((m) => m.mastered).length,
    [unitMastery]
  );

  // Load overview & levels once
  useEffect(() => {
    let active = true;
    Promise.all([fetchEcosystemOverview(), fetchEcosystemLevels()])
      .then(([ov, lvls]) => {
        if (!active) return;
        setOverview(ov);
        setLevels(lvls.levels);
      })
      .catch((err) => {
        if (!active) return;
        setErrorBanner(err instanceof Error ? err.message : 'Failed to load curriculum.');
      });
    return () => {
      active = false;
    };
  }, []);

  // Load 12 modules for selected CEFR level
  useEffect(() => {
    let active = true;
    setModulesLoading(true);
    fetchEcosystemModules(selectedLevel)
      .then(({ modules: rows }) => {
        if (!active) return;
        setModules(rows);
        // Auto-expand first module that contains an authored/generated lesson, else first module
        const firstAuthored = rows.find((m) =>
          m.lessons.some((l) => l.status === 'authored' || l.status === 'generated')
        );
        setExpandedModuleId(firstAuthored?.id ?? rows[0]?.id ?? null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorBanner(err instanceof Error ? err.message : 'Failed to load modules.');
      })
      .finally(() => {
        if (active) setModulesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedLevel]);

  // Load 23 courses when Courses tab is opened
  useEffect(() => {
    if (tab !== 'courses') return;
    let active = true;
    fetchEcosystemCourses(courseFilter === 'all' ? undefined : courseFilter)
      .then(({ courses: list }) => {
        if (active) setCourses(list);
      })
      .catch((err) => {
        if (active) setErrorBanner(err instanceof Error ? err.message : 'Failed to load courses.');
      });
    return () => {
      active = false;
    };
  }, [tab, courseFilter]);

  // Load Grammar reference topics when Grammar tab is opened
  useEffect(() => {
    if (tab !== 'grammar') return;
    let active = true;
    fetchGrammarTopics({
      level: grammarLevel === 'all' ? undefined : grammarLevel,
      q: grammarSearch.trim() || undefined,
    })
      .then(({ topics }) => {
        if (active) setGrammarTopics(topics);
      })
      .catch((err) => {
        if (active) setErrorBanner(err instanceof Error ? err.message : 'Failed to load grammar.');
      });
    return () => {
      active = false;
    };
  }, [tab, grammarLevel, grammarSearch]);

  // Load Reading Library when Reading tab opens
  useEffect(() => {
    if (tab !== 'reading') return;
    let active = true;
    fetchReadingMaterials({ level: readingLevel === 'all' ? undefined : readingLevel })
      .then(({ items }) => {
        if (active) setReadingItems(items);
      })
      .catch((err) => {
        if (active) setErrorBanner(err instanceof Error ? err.message : 'Failed to load reading.');
      });
    return () => {
      active = false;
    };
  }, [tab, readingLevel]);

  // Load Listening Library when Listening tab opens
  useEffect(() => {
    if (tab !== 'listening') return;
    let active = true;
    fetchListeningMaterials({
      level: listeningLevel === 'all' ? undefined : listeningLevel,
      accent: listeningAccent === 'all' ? undefined : listeningAccent,
    })
      .then(({ items }) => {
        if (active) setListeningItems(items);
      })
      .catch((err) => {
        if (active) setErrorBanner(err instanceof Error ? err.message : 'Failed to load listening.');
      });
    return () => {
      active = false;
    };
  }, [tab, listeningLevel, listeningAccent]);

  // Load Video Specs catalog when Video tab opens
  useEffect(() => {
    if (tab !== 'video') return;
    let active = true;
    fetchVideoSpecs()
      .then(({ items }) => {
        if (active) setVideoSpecs(items);
      })
      .catch((err) => {
        if (active) setErrorBanner(err instanceof Error ? err.message : 'Failed to load videos.');
      });
    return () => {
      active = false;
    };
  }, [tab]);

  const refreshOverview = useCallback(() => {
    fetchEcosystemOverview()
      .then(setOverview)
      .catch(() => {});
  }, []);

  const activeLevelMeta = useMemo(
    () => levels.find((l) => l.code === selectedLevel) ?? null,
    [levels, selectedLevel]
  );

  const openLessonFromDb = useCallback(async (lessonId: string, needsGenerate: boolean) => {
    setErrorBanner(null);
    setLessonBusyId(lessonId);
    try {
      const { lesson } = needsGenerate
        ? await generateEcosystemLesson(lessonId)
        : await fetchEcosystemLesson(lessonId);

      // Update local module list immediately so badge flips from Create -> Ready
      setModules((prev) =>
        prev.map((m) =>
          m.id === lesson.moduleId
            ? {
                ...m,
                lessons: m.lessons.map((l) =>
                  l.id === lesson.id ? { ...l, status: lesson.status } : l
                ),
              }
            : m
        )
      );

      setReviewWords(undefined);
      setActiveUnit(null);
      setActiveFullLesson(lesson);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Could not open this lesson right now.'
      );
    } finally {
      setLessonBusyId(null);
    }
  }, []);

  const handleOpenLessonSummary = useCallback(
    (lesson: LessonSummaryRecord) => {
      const ready = lesson.status === 'authored' || lesson.status === 'generated';
      void openLessonFromDb(lesson.id, !ready);
    },
    [openLessonFromDb]
  );

  const handleOpenNextLessonId = useCallback(
    async (nextId: string) => {
      try {
        const { lesson } = await fetchEcosystemLesson(nextId);
        const ready = lesson.status === 'authored' || lesson.status === 'generated';
        if (ready && lesson.pedagogy) {
          setActiveFullLesson(lesson);
        } else {
          await openLessonFromDb(nextId, true);
        }
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Failed to load next lesson.');
      }
    },
    [openLessonFromDb]
  );

  const handleOpenCourse = async (courseId: string) => {
    setErrorBanner(null);
    setCourseDetail(null);
    setCourseDetailLoading(true);
    try {
      const detail = await fetchEcosystemCourseDetail(courseId);
      setCourseDetail(detail);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to open course.');
    } finally {
      setCourseDetailLoading(false);
    }
  };

  const handleStartDailyReview = () => {
    const band = getCefrBandForCurriculum(userLevel);
    const due = entries.filter((e) => e.status === 'review' || e.status === 'learning');
    const source = due.length >= 3 ? due : entries;
    const sorted = [
      ...source.filter((e) => e.cefr === band),
      ...source.filter((e) => e.cefr !== band),
    ];
    setActiveUnit(null);
    setActiveFullLesson(null);
    setReviewWords(sorted.slice(0, 8));
  };

  const t = {
    pathTab: lang === 'uk' ? 'Шлях' : lang === 'ru' ? 'Путь' : 'Path',
    coursesTab: lang === 'uk' ? 'Курси' : lang === 'ru' ? 'Курсы' : 'Courses',
    grammarTab: lang === 'uk' ? 'Грам.' : lang === 'ru' ? 'Грамм.' : 'Grammar',
    readingTab: lang === 'uk' ? 'Читання' : lang === 'ru' ? 'Чтение' : 'Reading',
    listeningTab: lang === 'uk' ? 'Аудіо' : lang === 'ru' ? 'Аудио' : 'Audio',
    videoTab: lang === 'uk' ? 'Відео' : lang === 'ru' ? 'Видео' : 'Video',
    storiesTab: lang === 'uk' ? 'Сцени' : lang === 'ru' ? 'Сцены' : 'Scenes',
    aiChip: lang === 'uk' ? 'AI' : lang === 'ru' ? 'AI' : 'AI',
    writingChip: lang === 'uk' ? 'Письмо' : lang === 'ru' ? 'Письмо' : 'Writing',
    errorsChip: lang === 'uk' ? 'Помилки' : lang === 'ru' ? 'Ошибки' : 'Errors',
    videoHonestNote:
      lang === 'uk'
        ? 'Це структуровані сценарії відеоуроків (pre/while/post-watch + озвучення реплік). Живе відео потребує зовнішнього відеопровайдера / Veo.'
        : lang === 'ru'
        ? 'Это структурированные сценарии видеоуроков (pre/while/post-watch + озвучка реплик). Живое видео требует внешнего видеопровайдера / Veo.'
        : 'Structured video lesson specs (pre/while/post-watch + audio lines). Live video playback requires an external video provider / Veo.',
    jumpScenes:
      lang === 'uk' ? 'Відкрити 12 діалог-сцен' : lang === 'ru' ? 'Открыть 12 диалог-сцен' : 'Open 12 dialogue scenes',
    levelWord: lang === 'uk' ? 'Рівень' : lang === 'ru' ? 'Уровень' : 'Lvl',
    days: lang === 'uk' ? 'дн.' : lang === 'ru' ? 'дн.' : 'd',
    minWord: lang === 'uk' ? 'хв' : lang === 'ru' ? 'мин' : 'min',
    hours: lang === 'uk' ? 'год' : lang === 'ru' ? 'ч' : 'h',
    ready: lang === 'uk' ? 'Готовий' : lang === 'ru' ? 'Готов' : 'Ready',
    create: lang === 'uk' ? 'Створити' : lang === 'ru' ? 'Создать' : 'Build',
    creating:
      lang === 'uk'
        ? 'Готуємо урок та зберігаємо в базу…'
        : lang === 'ru'
        ? 'Создаём урок и сохраняем в базу…'
        : 'Authoring lesson & saving to database…',
    doneStory: lang === 'uk' ? 'Пройдено' : lang === 'ru' ? 'Пройдено' : 'Completed',
    openStory: lang === 'uk' ? 'Відкрити сцену' : lang === 'ru' ? 'Открыть сцену' : 'Play scene',
    masteredLabel: lang === 'uk' ? 'Засвоєно' : lang === 'ru' ? 'Освоено' : 'Mastered',
    grammarSearchPlaceholder:
      lang === 'uk' ? 'Пошук правила…' : lang === 'ru' ? 'Поиск правила…' : 'Search grammar…',
    modulesWord: lang === 'uk' ? 'мод.' : lang === 'ru' ? 'мод.' : 'mod.',
    lessonsWord: lang === 'uk' ? 'ур.' : lang === 'ru' ? 'ур.' : 'les.',
    openGuide: lang === 'uk' ? 'Відкрити розбір' : lang === 'ru' ? 'Открыть разбор' : 'Open guide',
    openCourse: lang === 'uk' ? 'Програма курсу' : lang === 'ru' ? 'Программа' : 'Syllabus',
  };

  return (
    <div className="glass-stage-rise w-full flex flex-col gap-3 pb-28">
      {/* Header */}
      <header className="w-full flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-col min-w-0">
          <h1 className="font-display text-[20px] leading-[1.15] font-bold tracking-[-0.025em] text-[var(--ink-primary)] truncate">
            {copy.title}
          </h1>
          <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums truncate">
            {completedUnitIds.length}/{overview?.lessonsCount ?? 672} {t.lessonsWord} · ★ {masteredCount}
          </span>
        </div>

        <LiquidButton
          variant="glass"
          haptic="light"
          aria-label={dict.nav.openSwitcher}
          onClick={onOpenSwitcher}
          className="h-11 w-11 rounded-full p-0 shrink-0"
        >
          <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
        </LiquidButton>
      </header>

      {/* Streak & XP Compact HUD */}
      <section className="liquid-glass-panel rounded-[22px] px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400/25 to-orange-500/20 border border-amber-400/35 inline-flex items-center justify-center">
            <Flame
              className={`w-[18px] h-[18px] ${
                streakDays > 0 ? 'text-amber-500 fill-amber-500/40' : 'text-[var(--ink-muted)]'
              }`}
              strokeWidth={2}
            />
          </span>
          <div className="flex flex-col leading-tight tabular-nums">
            <span className="font-display text-[15.5px] font-bold text-[var(--ink-primary)]">
              {streakDays} {t.days}
            </span>
            <span className="text-[10px] font-medium text-[var(--ink-muted)]">
              {xp} XP
            </span>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <div className="flex items-center justify-between text-[10.5px] font-semibold tabular-nums text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
              <Zap className="w-3 h-3" />
              {t.levelWord} {xpInfo.level}
            </span>
            <span>
              {overview?.modulesCount ?? 84} {t.modulesWord} · {overview?.coursesCount ?? 23}{' '}
              {pluralCourses(overview?.coursesCount ?? 23, lang)}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--glass-bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300"
              style={{ width: `${xpInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Scrollable Ecosystem Section Strip + AI / Writing / Error Lab launchers */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar chip-scroll-fade pr-4 pb-1">
        {(
          [
            { key: 'path', label: t.pathTab, badge: overview?.lessonsCount ?? 672 },
            { key: 'courses', label: t.coursesTab, badge: overview?.coursesCount ?? 23 },
            { key: 'grammar', label: t.grammarTab, badge: overview?.grammarTopicsCount ?? 34 },
            { key: 'reading', label: t.readingTab, badge: overview?.readingCount ?? 21 },
            { key: 'listening', label: t.listeningTab, badge: overview?.listeningCount ?? 21 },
            { key: 'video', label: t.videoTab, badge: overview?.videoSpecsCount ?? 10 },
            { key: 'stories', label: t.storiesTab, badge: INTERACTIVE_STORIES.length },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                triggerHaptic('selection');
              }}
              className={`h-10 rounded-2xl px-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                active
                  ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-sm'
                  : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] border-[var(--glass-border)]'
              }`}
            >
              <span>{item.label}</span>
              <span className={`text-[10px] tabular-nums ${active ? 'opacity-85' : 'opacity-65'}`}>
                {item.badge}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setAiTutorMode('personal_teacher');
            setAiTutorOpen(true);
            triggerHaptic('light');
          }}
          className="h-10 rounded-2xl px-3 inline-flex items-center gap-1 text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border border-indigo-500/35 bg-indigo-500/14 text-indigo-700 dark:text-indigo-200"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t.aiChip}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setWritingOpen(true);
            triggerHaptic('light');
          }}
          className="h-10 rounded-2xl px-3 inline-flex items-center gap-1 text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border border-violet-500/30 bg-violet-500/12 text-violet-700 dark:text-violet-200"
        >
          <PenTool className="w-3.5 h-3.5" />
          <span>{t.writingChip}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorLabOpen(true);
            triggerHaptic('light');
          }}
          className="h-10 rounded-2xl px-3 inline-flex items-center gap-1 text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-200"
        >
          <Target className="w-3.5 h-3.5" />
          <span>{t.errorsChip}</span>
          {(overview?.openErrorsCount ?? 0) > 0 && (
            <span className="tabular-nums">({overview?.openErrorsCount})</span>
          )}
        </button>
      </div>

      {/* Inline Error Notice */}
      {errorBanner && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-[12px] text-rose-700 dark:text-rose-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1 leading-snug">{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-[11px] font-bold underline cursor-pointer shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* TAB 1: FULL 672-LESSON ROADMAP (7 LEVELS × 12 MODULES × 8 LESSONS) */}
      {tab === 'path' && (
        <>
          {/* Smart Daily Review CTA */}
          <section className="liquid-glass-panel rounded-[22px] p-3.5 flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <h2 className="font-display text-[14.5px] font-bold text-[var(--ink-primary)] truncate">
                {copy.dailyReviewTitle}
              </h2>
              <span className="text-[11.5px] text-[var(--ink-secondary)] tabular-nums truncate">
                {dueCount} · {userLevel === 'A0' ? 'Pre-A1' : userLevel}
              </span>
            </div>
            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={handleStartDailyReview}
              className="h-9 rounded-xl px-3.5 text-[12px] font-semibold shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{copy.startReview}</span>
            </LiquidButton>
          </section>

          {/* 7-Level CEFR Selector Strip */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar chip-scroll-fade pr-4 pb-0.5">
            {LEVEL_CODES.map((code) => {
              const active = selectedLevel === code;
              const meta = levels.find((l) => l.code === code);
              return (
                <LiquidButton
                  key={code}
                  variant={active ? 'primary' : 'glass'}
                  haptic="selection"
                  onClick={() => setSelectedLevel(code)}
                  className="h-9 rounded-full px-3 text-[11.5px] font-bold whitespace-nowrap tabular-nums shrink-0"
                >
                  <span>{code === 'A0' ? 'Pre-A1' : code}</span>
                  {meta && meta.authoredCount > 0 && (
                    <span className="text-[9.5px] opacity-80">({meta.authoredCount})</span>
                  )}
                </LiquidButton>
              );
            })}
          </div>

          {/* Active Level Can-Do Banner */}
          {activeLevelMeta && (
            <div
              className={`rounded-[22px] bg-gradient-to-br ${activeLevelMeta.accentGradient} border border-[var(--glass-border)] p-3.5 flex flex-col gap-1.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-7 px-2.5 rounded-lg bg-[var(--ink-primary)] text-[var(--canvas-base)] text-[11.5px] font-display font-bold inline-flex items-center shrink-0">
                    {activeLevelMeta.label}
                  </span>
                  <h3 className="font-display text-[15px] font-bold text-[var(--ink-primary)] truncate">
                    {activeLevelMeta.title[lang].replace(
                      new RegExp(`^${activeLevelMeta.label}\\s*[·•-]\\s*`, 'i'),
                      ''
                    )}
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-[var(--ink-secondary)] tabular-nums shrink-0">
                  {activeLevelMeta.moduleCount} {t.modulesWord} · {activeLevelMeta.lessonCount}{' '}
                  {t.lessonsWord}
                </span>
              </div>
              <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                {activeLevelMeta.canDo[lang]}
              </p>
            </div>
          )}

          {/* 12 Expandable Thematic Modules */}
          {modulesLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-[13px] text-[var(--ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>…</span>
            </div>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-start">
              {modules.map((mod) => {
                const isOpen = expandedModuleId === mod.id;
                const readyCount = mod.lessons.filter(
                  (l) => l.status === 'authored' || l.status === 'generated'
                ).length;
                const doneCount = mod.lessons.filter((l) =>
                  completedUnitIds.includes(l.id)
                ).length;

                return (
                  <li
                    key={mod.id}
                    className="liquid-glass-panel rounded-[22px] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedModuleId(isOpen ? null : mod.id);
                        triggerHaptic('selection');
                      }}
                      className="w-full p-3.5 flex items-start justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tabular-nums">
                          <span className="text-[var(--accent-primary)]">
                            M{mod.moduleNumber}
                          </span>
                          <span className="text-[var(--ink-muted)]">
                            · {mod.lessons.length} {t.lessonsWord}
                          </span>
                          {readyCount > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-300">
                              · {readyCount} {pluralReady(readyCount, lang)}
                            </span>
                          )}
                          {doneCount > 0 && (
                            <span className="text-amber-600 dark:text-amber-300">
                              · ✓ {doneCount}
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-[15px] font-bold text-[var(--ink-primary)] leading-snug">
                          {mod.title[lang]}
                        </h4>
                        <span className="text-[11.5px] text-[var(--ink-secondary)] leading-snug line-clamp-2">
                          {mod.canDo[lang]}
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[var(--ink-muted)] shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[var(--ink-muted)] shrink-0 mt-1" />
                      )}
                    </button>

                    {isOpen && (
                      <ul className="px-3 pb-3 pt-2 border-t border-[var(--divider-hairline)] flex flex-col gap-1.5">
                        {mod.lessons.map((lesson) => {
                          const isReady =
                            lesson.status === 'authored' || lesson.status === 'generated';
                          const isDone = completedUnitIds.includes(lesson.id);
                          const mastery = unitMastery[lesson.id];
                          const archMeta = ARCHETYPE_META[lesson.archetype];
                          const ArchIcon = archMeta.icon;
                          const isBusy = lessonBusyId === lesson.id;

                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                disabled={Boolean(lessonBusyId)}
                                onClick={() => handleOpenLessonSummary(lesson)}
                                className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition-transform active:scale-[0.99] disabled:opacity-60"
                              >
                                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold ${archMeta.colorClass}`}
                                    >
                                      <ArchIcon className="w-2.5 h-2.5" strokeWidth={2.2} />
                                      {archMeta.label[lang]}
                                    </span>
                                    <span className="text-[10.5px] font-semibold text-[var(--ink-muted)] tabular-nums">
                                      #{lesson.lessonNumber} · {lesson.estimatedMinutes} {t.minWord}
                                    </span>
                                    {mastery?.mastered && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
                                        <Star className="w-2.5 h-2.5 fill-current" />
                                        {mastery.bestAccuracy}%
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[13px] font-semibold text-[var(--ink-primary)] leading-snug truncate">
                                    {lesson.title[lang]}
                                  </span>
                                </div>

                                <span
                                  className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 text-[10.5px] font-bold shrink-0 ${
                                    isBusy
                                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                      : isDone
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : isReady
                                      ? 'bg-[var(--accent-primary)] text-white'
                                      : 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                  }`}
                                >
                                  {isBusy ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : isReady ? (
                                    <Play className="w-3 h-3" />
                                  ) : (
                                    <Sparkles className="w-3 h-3" />
                                  )}
                                  <span>
                                    {isBusy
                                      ? '…'
                                      : isDone
                                      ? '✓'
                                      : isReady
                                      ? t.ready
                                      : t.create}
                                  </span>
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
          )}
        </>
      )}

      {/* TAB 2: 23 SPECIALIZED COURSES */}
      {tab === 'courses' && (
        <>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar chip-scroll-fade pr-4 pb-0.5">
            {COURSE_CATEGORY_FILTERS.map((cat) => (
              <LiquidButton
                key={cat.key}
                variant={courseFilter === cat.key ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setCourseFilter(cat.key)}
                className="h-9 rounded-full px-3 text-[11.5px] font-semibold whitespace-nowrap shrink-0"
              >
                {cat.label[lang]}
              </LiquidButton>
            ))}
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {courses.map((course) => (
              <li
                key={course.id}
                className="liquid-glass-panel rounded-[24px] p-3.5 flex flex-col gap-2.5 overflow-hidden"
              >
                <div
                  className={`rounded-2xl bg-gradient-to-br ${course.accentGradient} border border-[var(--glass-border)] p-3 flex items-start gap-3`}
                >
                  <span className="h-10 w-10 rounded-xl bg-white/70 dark:bg-slate-900/50 border border-[var(--glass-border)] inline-flex items-center justify-center shrink-0">
                    {renderCourseIcon(course.iconName)}
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-[10.5px] font-bold uppercase text-[var(--accent-primary)] tabular-nums">
                      {course.cefrFrom === 'A0' ? 'Pre-A1' : course.cefrFrom} → {course.cefrTo} ·{' '}
                      <Clock className="inline w-3 h-3 -mt-0.5" /> {course.estimatedHours} {t.hours}
                    </span>
                    <h3 className="font-display text-[15.5px] font-bold text-[var(--ink-primary)] leading-snug">
                      {course.title[lang]}
                    </h3>
                    <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                      {course.subtitle[lang]}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span className="text-[11px] font-medium text-[var(--ink-muted)] tabular-nums truncate">
                    {course.moduleIds.length} {t.modulesWord} · {course.grammarIds.length}{' '}
                    {t.grammarTab.toLowerCase()}
                  </span>
                  <LiquidButton
                    variant="primary"
                    haptic="light"
                    onClick={() => void handleOpenCourse(course.id)}
                    className="h-9 rounded-xl px-3.5 text-[12px] font-semibold shrink-0"
                  >
                    <span>{t.openCourse}</span>
                  </LiquidButton>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* TAB 3: 14-FIELD GRAMMAR REFERENCE LIBRARY */}
      {tab === 'grammar' && (
        <>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={grammarSearch}
              onChange={(e) => setGrammarSearch(e.target.value)}
              placeholder={t.grammarSearchPlaceholder}
              className="liquid-input h-10 w-full rounded-2xl pl-9 pr-3 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar chip-scroll-fade pr-4 pb-0.5">
            <LiquidButton
              variant={grammarLevel === 'all' ? 'primary' : 'glass'}
              haptic="selection"
              onClick={() => setGrammarLevel('all')}
              className="h-8 rounded-full px-3 text-[11px] font-semibold shrink-0"
            >
              {copy.allLevels}
            </LiquidButton>
            {LEVEL_CODES.map((code) => (
              <LiquidButton
                key={code}
                variant={grammarLevel === code ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setGrammarLevel(code)}
                className="h-8 rounded-full px-2.5 text-[11px] font-bold shrink-0"
              >
                {code === 'A0' ? 'Pre-A1' : code}
              </LiquidButton>
            ))}
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {grammarTopics.map((topic) => (
              <li
                key={topic.id}
                className="liquid-glass-panel rounded-[22px] p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[10.5px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                      {topic.cefr === 'A0' ? 'Pre-A1' : topic.cefr} · {topic.category}
                    </span>
                    <h3 className="font-display text-[15px] font-bold text-[var(--ink-primary)] leading-snug">
                      {topic.title[lang]}
                    </h3>
                  </div>
                </div>
                <code className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-2.5 py-1.5 font-mono text-[11.5px] text-[var(--accent-primary)] truncate">
                  {topic.formula}
                </code>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {topic.examples.length} ex · {topic.exercises.length} pr · {topic.quiz.length} quiz
                  </span>
                  <LiquidButton
                    variant="glass"
                    haptic="light"
                    onClick={() => setActiveGrammar(topic)}
                    className="h-9 rounded-xl px-3 text-[12px] font-semibold shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{t.openGuide}</span>
                  </LiquidButton>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* TAB: READING LIBRARY (14 CEFR TEXTS, ALL 12 GENRES) */}
      {tab === 'reading' && (
        <>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar chip-scroll-fade pr-4 pb-0.5">
            <LiquidButton
              variant={readingLevel === 'all' ? 'primary' : 'glass'}
              haptic="selection"
              onClick={() => setReadingLevel('all')}
              className="h-8 rounded-full px-3 text-[11px] font-semibold shrink-0"
            >
              {copy.allLevels}
            </LiquidButton>
            {LEVEL_CODES.map((code) => (
              <LiquidButton
                key={code}
                variant={readingLevel === code ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setReadingLevel(code)}
                className="h-8 rounded-full px-2.5 text-[11px] font-bold shrink-0"
              >
                {code === 'A0' ? 'Pre-A1' : code}
              </LiquidButton>
            ))}
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {readingItems.map((item) => (
              <li key={item.id} className="liquid-glass-panel rounded-[22px] p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase text-violet-600 dark:text-violet-300">
                  <span>
                    {item.cefr === 'A0' ? 'Pre-A1' : item.cefr} · {item.genre.replace('_', ' ')}
                  </span>
                  <span className="tabular-nums text-[var(--ink-muted)]">
                    {item.wordCount} w · {item.estimatedMinutes} {t.minWord}
                  </span>
                </div>
                <h3 className="font-display text-[15.5px] font-bold text-[var(--ink-primary)] leading-snug">
                  {item.title[lang]}
                </h3>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--ink-muted)] truncate">
                    {item.glossary.length} words · {item.questions.length} Q · {item.licenseType === 'public_domain' ? 'Public domain' : 'Original'}
                  </span>
                  <LiquidButton
                    variant="primary"
                    haptic="light"
                    onClick={() => setActiveReading(item)}
                    className="h-9 rounded-xl px-3.5 text-[12px] font-semibold shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{t.readingTab}</span>
                  </LiquidButton>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* TAB: LISTENING LIBRARY (14 TRACKS, ALL 12 FORMATS) */}
      {tab === 'listening' && (
        <>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar chip-scroll-fade pr-4 pb-0.5">
            {(['all', 'en-GB', 'en-US'] as const).map((ac) => (
              <LiquidButton
                key={ac}
                variant={listeningAccent === ac ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setListeningAccent(ac)}
                className="h-8 rounded-full px-3 text-[11px] font-bold shrink-0"
              >
                {ac === 'all' ? 'UK + US' : ac === 'en-GB' ? 'UK' : 'US'}
              </LiquidButton>
            ))}
            {LEVEL_CODES.map((code) => (
              <LiquidButton
                key={code}
                variant={listeningLevel === code ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setListeningLevel(listeningLevel === code ? 'all' : code)}
                className="h-8 rounded-full px-2.5 text-[11px] font-bold shrink-0"
              >
                {code === 'A0' ? 'Pre-A1' : code}
              </LiquidButton>
            ))}
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {listeningItems.map((item) => (
              <li key={item.id} className="liquid-glass-panel rounded-[22px] p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase text-cyan-600 dark:text-cyan-300">
                  <span>
                    {item.cefr === 'A0' ? 'Pre-A1' : item.cefr} · {item.format.replace('_', ' ')} ·{' '}
                    {item.accent === 'en-GB' ? 'UK' : 'US'}
                  </span>
                  <span className="tabular-nums text-[var(--ink-muted)]">{item.durationSec}s</span>
                </div>
                <h3 className="font-display text-[15.5px] font-bold text-[var(--ink-primary)] leading-snug">
                  {item.title[lang]}
                </h3>
                <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                  {item.summary[lang]}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span
                      className={`text-[10.5px] font-semibold inline-flex items-center gap-1 ${
                        item.audioStatus === 'audio_ready'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {item.audioStatus === 'audio_ready'
                        ? lang === 'uk'
                          ? 'Аудіо готове'
                          : lang === 'ru'
                          ? 'Аудио готово'
                          : 'Audio ready'
                        : lang === 'uk'
                        ? 'Озвучка по сегментах'
                        : lang === 'ru'
                        ? 'Озвучка по сегментам'
                        : 'Segment TTS'}
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {item.segments.length} seg · {item.questions.length} Q · Dictation
                    </span>
                  </div>
                  <LiquidButton
                    variant="primary"
                    haptic="light"
                    onClick={() => setActiveListening(item)}
                    className="h-9 rounded-xl px-3.5 text-[12px] font-semibold shrink-0"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>{lang === 'uk' ? 'Слухати' : lang === 'ru' ? 'Слушать' : 'Play'}</span>
                  </LiquidButton>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* TAB: VIDEO LESSONS */}
      {tab === 'video' && (() => {
        const readyVideosCount = videoSpecs.filter(
          (v) => (v.status === 'ready' || v.status === 'linked_stream') && Boolean(v.streamUrl || v.mediaAssetId)
        ).length;
        return (
        <>
          <div
            className={`rounded-2xl border p-3.5 flex flex-col gap-2 ${
              readyVideosCount > 0
                ? 'bg-emerald-500/12 border-emerald-500/30'
                : 'bg-amber-500/12 border-amber-500/30'
            }`}
          >
            <p
              className={`text-[12px] leading-snug ${
                readyVideosCount > 0
                  ? 'text-emerald-900 dark:text-emerald-100'
                  : 'text-amber-900 dark:text-amber-100'
              }`}
            >
              {readyVideosCount > 0
                ? lang === 'uk'
                  ? `Готово до перегляду: ${readyVideosCount} з ${videoSpecs.length} відеоуроків (озвучка, слайди та субтитри, без платних сервісів).`
                  : lang === 'ru'
                  ? `Готово к просмотру: ${readyVideosCount} из ${videoSpecs.length} видеоуроков (озвучка, слайды и субтитры, бесплатно без сторонних ключей).`
                  : `Ready to watch: ${readyVideosCount} of ${videoSpecs.length} video lessons (voiced slides + synced subtitles, zero paid keys needed).`
                : t.videoHonestNote}
            </p>
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => setTab('stories')}
              className="h-9 rounded-xl text-[12px] font-bold"
            >
              <Film className="w-3.5 h-3.5" />
              <span>{t.jumpScenes}</span>
            </LiquidButton>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {videoSpecs.map((spec) => {
              const isPlayable =
                (spec.status === 'ready' || spec.status === 'linked_stream') &&
                Boolean(spec.streamUrl || spec.mediaAssetId);
              return (
                <li key={spec.id} className="liquid-glass-panel rounded-[22px] p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase text-amber-600 dark:text-amber-300">
                    <span>
                      {spec.cefr === 'A0' ? 'Pre-A1' : spec.cefr} · {spec.type.replace('_', ' ')} ·{' '}
                      {spec.accent === 'en-GB' ? 'UK' : 'US'}
                    </span>
                    <span className="tabular-nums text-[var(--ink-muted)]">{spec.durationSec}s</span>
                  </div>
                  <h3 className="font-display text-[15px] font-bold text-[var(--ink-primary)] leading-snug">
                    {spec.title[lang]}
                  </h3>
                  <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                    {spec.summary[lang]}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10.5px] font-semibold inline-flex items-center gap-1 ${
                        isPlayable
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {isPlayable ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'uk' ? 'Відео готове' : lang === 'ru' ? 'Видео готово' : 'Video ready'}
                          </span>
                        </>
                      ) : (
                        <span>
                          {lang === 'uk'
                            ? 'Сценарій готовий'
                            : lang === 'ru'
                            ? 'Сценарий готов'
                            : 'Spec ready'}
                        </span>
                      )}
                    </span>
                    <LiquidButton
                      variant={isPlayable ? 'primary' : 'glass'}
                      haptic="light"
                      onClick={() => setActiveVideoSpec(spec)}
                      className="h-9 rounded-xl px-3.5 text-[12px] font-semibold shrink-0"
                    >
                      {isPlayable ? <Play className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
                      <span>
                        {isPlayable
                          ? lang === 'uk'
                            ? 'Дивитись'
                            : lang === 'ru'
                            ? 'Смотреть'
                            : 'Watch'
                          : t.openGuide}
                      </span>
                    </LiquidButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
        );
      })()}

      {/* TAB 4: MOVIE-STYLE DIALOGUE EPISODES */}
      {tab === 'stories' && (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {INTERACTIVE_STORIES.map((story) => {
            const done = completedStoryIds.includes(story.id);
            return (
              <li
                key={story.id}
                className="liquid-glass-panel rounded-[24px] p-3.5 flex flex-col gap-2.5 overflow-hidden"
              >
                <div
                  className={`rounded-2xl bg-gradient-to-br ${story.accentGradient} border border-[var(--glass-border)] p-3 flex items-start justify-between gap-2`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--accent-primary)]">
                      {story.level} · {story.sceneBadge[lang]} · {story.estimatedMinutes} {t.minWord}
                    </span>
                    <h3 className="font-display text-[16px] font-bold text-[var(--ink-primary)] leading-snug">
                      {story.title[lang]}
                    </h3>
                    <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                      {story.summary[lang]}
                    </p>
                  </div>
                  {done && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {story.lines.length} lines · {story.glossary.length} words · +20 XP
                  </span>
                  <LiquidButton
                    variant={done ? 'glass' : 'primary'}
                    haptic="medium"
                    onClick={() => setActiveStory(story)}
                    className="h-9 rounded-xl px-3.5 text-[12px] font-semibold shrink-0"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>{done ? t.doneStory : t.openStory}</span>
                  </LiquidButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Subtle Authoring Overlay when generating a syllabus lesson on-demand */}
      {lessonBusyId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/35 backdrop-blur-sm px-6 pointer-events-none">
          <div className="rounded-2xl bg-white/95 dark:bg-[#131d2f]/95 border border-[var(--glass-border)] px-5 py-4 flex items-center gap-3 shadow-[var(--glass-shadow)]">
            <Loader2 className="w-5 h-5 text-[var(--accent-primary)] animate-spin shrink-0" />
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {t.creating}
            </span>
          </div>
        </div>
      )}

      <LessonRunner
        unit={activeUnit}
        fullLesson={activeFullLesson}
        reviewWords={reviewWords}
        reviewLevel={userLevel}
        onOpenLessonId={(id) => void handleOpenNextLessonId(id)}
        onClose={() => {
          setActiveUnit(null);
          setActiveFullLesson(null);
          setReviewWords(undefined);
        }}
      />

      <GrammarTopicSheet topic={activeGrammar} onClose={() => setActiveGrammar(null)} />

      <CourseDetailSheet
        detail={courseDetail}
        loading={courseDetailLoading}
        onClose={() => {
          setCourseDetail(null);
          setCourseDetailLoading(false);
        }}
        onOpenLesson={handleOpenLessonSummary}
        onOpenGrammar={(topic) => {
          setCourseDetail(null);
          setActiveGrammar(topic);
        }}
        onOpenStory={(story) => setActiveStory(story)}
        onNavigateExams={onNavigate ? () => onNavigate('exams') : undefined}
        onNavigateLibrary={onNavigate ? () => onNavigate('library') : undefined}
      />

      <StoryPlayer story={activeStory} onClose={() => setActiveStory(null)} />

      <ReadingPlayerSheet
        material={activeReading}
        onClose={() => {
          setActiveReading(null);
          refreshOverview();
        }}
        onCompleted={refreshOverview}
      />

      <ListeningPlayerSheet
        material={activeListening}
        onClose={() => {
          setActiveListening(null);
          refreshOverview();
        }}
        onCompleted={refreshOverview}
      />

      <VideoSpecSheet
        spec={activeVideoSpec}
        onClose={() => {
          setActiveVideoSpec(null);
          refreshOverview();
        }}
      />

      <AiTutorSheet
        open={aiTutorOpen}
        initialMode={aiTutorMode}
        onClose={() => setAiTutorOpen(false)}
      />

      <WritingCoachSheet open={writingOpen} onClose={() => setWritingOpen(false)} />

      <ErrorLabSheet
        open={errorLabOpen}
        onClose={() => setErrorLabOpen(false)}
        onChanged={refreshOverview}
        onAskAiTutor={() => {
          setAiTutorMode('grammar_tutor');
          setAiTutorOpen(true);
        }}
      />
    </div>
  );
}
