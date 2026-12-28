import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Database,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { fetchLexicon } from '../../app/ecosystemApi';
import type { LexiconCategory, LexiconEntryRecord } from '../../contracts/ecosystem';
import type { CefrLevel, EntryKind, SrsStatus, VocabEntry } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { speakEnglish } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import { triggerHaptic } from '../../utils/haptics';
import { filterVocabEntries } from '../../utils/vocab-filter';
import { useI18n } from '../i18n';
import { ImportWordsSheet } from '../components/ImportWordsSheet';
import { LiquidButton } from '../components/LiquidButton';
import { VocabDetailSheet } from '../components/VocabDetailSheet';
import { VocabEditorSheet } from '../components/VocabEditorSheet';

const LEXICON_BASES: Array<{
  key: LexiconCategory;
  label: { ru: string; uk: string; en: string };
}> = [
  { key: 'phrasal_verbs', label: { ru: 'Фразовые', uk: 'Фразові', en: 'Phrasal' } },
  { key: 'collocations', label: { ru: 'Коллокации', uk: 'Колокації', en: 'Collocations' } },
  { key: 'idioms', label: { ru: 'Идиомы', uk: 'Ідіоми', en: 'Idioms' } },
  { key: 'slang', label: { ru: 'Сленг', uk: 'Сленг', en: 'Slang' } },
  { key: 'expressions', label: { ru: 'Выражения', uk: 'Вирази', en: 'Expressions' } },
  { key: 'academic', label: { ru: 'Академ.', uk: 'Академ.', en: 'Academic' } },
  { key: 'business', label: { ru: 'Бизнес', uk: 'Бізнес', en: 'Business' } },
  { key: 'everyday', label: { ru: 'Повседнев.', uk: 'Щодня', en: 'Everyday' } },
  { key: 'irregular_verbs', label: { ru: 'Неправ. гл.', uk: 'Неправ. дієсл.', en: 'Irregular' } },
  { key: 'confusing_words', label: { ru: 'Путаница', uk: 'Плутанина', en: 'Confusing' } },
  { key: 'synonyms', label: { ru: 'Синонимы', uk: 'Синоніми', en: 'Synonyms' } },
];

type LibrarySectionTab = SrsStatus | 'all' | 'favorites' | 'mine';

const CEFR_FILTERS: Array<CefrLevel | 'all'> = ['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const KIND_FILTERS: Array<EntryKind | 'all'> = [
  'all',
  'word',
  'phrasal_verb',
  'idiom',
  'collocation',
  'sentence',
];

interface LibraryScreenProps {
  onBack: () => void;
  onOpenSwitcher: () => void;
}

export function LibraryScreen({ onOpenSwitcher }: LibraryScreenProps) {
  const { preferences } = useAuth();
  const { dict } = useI18n();
  const { entries, toggleFavorite, saveEntry } = useVocabulary();
  const lang = preferences.uiLanguage;

  const [mode, setMode] = useState<'personal' | 'bases'>('personal');
  const [baseCategory, setBaseCategory] = useState<LexiconCategory>('phrasal_verbs');
  const [baseCefr, setBaseCefr] = useState<CefrLevel | 'all'>('all');
  const [baseItems, setBaseItems] = useState<LexiconEntryRecord[]>([]);
  const [baseTotal, setBaseTotal] = useState(0);
  const [baseLoading, setBaseLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [sectionTab, setSectionTab] = useState<LibrarySectionTab>('all');
  const [cefrFilter, setCefrFilter] = useState<CefrLevel | 'all'>('all');
  const [kindFilter, setKindFilter] = useState<EntryKind | 'all'>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [speechNotice, setSpeechNotice] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<VocabEntry | null>(null);
  const [displayLimit, setDisplayLimit] = useState(120);

  const personalEnglishSet = useMemo(
    () => new Set(entries.map((e) => e.english.trim().toLowerCase())),
    [entries]
  );

  useEffect(() => {
    if (mode !== 'bases') return;
    let active = true;
    setBaseLoading(true);
    fetchLexicon({
      category: baseCategory,
      cefr: baseCefr === 'all' ? undefined : baseCefr,
      q: search.trim() || undefined,
      limit: 120,
    })
      .then((res) => {
        if (!active) return;
        setBaseItems(res.items);
        setBaseTotal(res.total);
      })
      .catch(() => {
        if (!active) return;
        setBaseItems([]);
        setBaseTotal(0);
      })
      .finally(() => {
        if (active) setBaseLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, baseCategory, baseCefr, search]);

  const activeAdvancedCount = (cefrFilter !== 'all' ? 1 : 0) + (kindFilter !== 'all' ? 1 : 0);

  const sectionCounts = useMemo(() => {
    const counts = {
      all: entries.length,
      new: 0,
      learning: 0,
      review: 0,
      mastered: 0,
      favorites: 0,
      mine: 0,
    };
    entries.forEach((e) => {
      counts[e.status] += 1;
      if (e.isFavorite) counts.favorites += 1;
      if (e.source === 'user' || e.source === 'import') counts.mine += 1;
    });
    return counts;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const base =
      sectionTab === 'favorites'
        ? entries.filter((e) => Boolean(e.isFavorite))
        : sectionTab === 'mine'
        ? entries.filter((e) => e.source === 'user' || e.source === 'import')
        : entries;
    const statusParam: SrsStatus | 'all' =
      sectionTab === 'favorites' || sectionTab === 'mine' ? 'all' : sectionTab;
    return filterVocabEntries(base, {
      search,
      status: statusParam,
      cefr: cefrFilter,
      kind: kindFilter,
    });
  }, [entries, search, sectionTab, cefrFilter, kindFilter]);

  const selectedEntry = useMemo(
    () => (selectedId ? entries.find((item) => item.id === selectedId) ?? null : null),
    [entries, selectedId]
  );

  const tabDefs: { key: LibrarySectionTab; label: string; count: number }[] = [
    { key: 'all', label: dict.library.all, count: sectionCounts.all },
    {
      key: 'new',
      label: lang === 'uk' ? 'Не початі' : lang === 'ru' ? 'Не начатые' : 'Not started',
      count: sectionCounts.new,
    },
    {
      key: 'learning',
      label: lang === 'uk' ? 'В процесі' : lang === 'ru' ? 'В процессе' : 'Learning',
      count: sectionCounts.learning,
    },
    {
      key: 'review',
      label: lang === 'uk' ? 'На повторі' : lang === 'ru' ? 'Повтор' : 'Review',
      count: sectionCounts.review,
    },
    {
      key: 'mastered',
      label: lang === 'uk' ? 'Вивчені' : lang === 'ru' ? 'Выученные' : 'Mastered',
      count: sectionCounts.mastered,
    },
    {
      key: 'favorites',
      label: lang === 'uk' ? 'Обране ★' : lang === 'ru' ? 'Избранное ★' : 'Favorites ★',
      count: sectionCounts.favorites,
    },
    {
      key: 'mine',
      label: lang === 'uk' ? 'Мої / Імпорт' : lang === 'ru' ? 'Мои / Импорт' : 'My / Imports',
      count: sectionCounts.mine,
    },
  ];

  const handleResetFilters = () => {
    setSearch('');
    setSectionTab('all');
    setCefrFilter('all');
    setKindFilter('all');
    triggerHaptic('light');
  };

  const handleOpenCreate = () => {
    setEditingEntry(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (entry: VocabEntry) => {
    setSelectedId(null);
    setEditingEntry(entry);
    setEditorOpen(true);
  };

  const handleSpeak = (text: string) => {
    const ok = speakEnglish(text, preferences.accent);
    if (!ok) {
      setSpeechNotice(true);
      triggerHaptic('error');
    } else {
      setSpeechNotice(false);
    }
  };

  const formatTranslation = (entry: VocabEntry): string => {
    if (preferences.uiLanguage === 'ru') return entry.translationRu || entry.translationUk || '—';
    if (preferences.uiLanguage === 'uk') return entry.translationUk || entry.translationRu || '—';
    if (entry.translationRu && entry.translationUk) {
      return `${entry.translationRu} · ${entry.translationUk}`;
    }
    return entry.translationRu || entry.translationUk || '—';
  };

  return (
    <div className="glass-swap-in flex flex-col gap-3.5 pb-28">
      {/* Compact Header (Root tab: no redundant back button) */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-col min-w-0">
          <h1 className="font-display text-[24px] leading-[1.12] font-bold tracking-[-0.025em] text-[var(--ink-primary)] truncate">
            {dict.library.title}
          </h1>
          <p className="text-[12.5px] font-medium text-[var(--ink-muted)] tabular-nums truncate">
            {mode === 'bases'
              ? `${LEXICON_BASES.find((b) => b.key === baseCategory)?.label[lang] ?? ''} · ${baseTotal} ${dict.library.countLabel}`
              : `${filteredEntries.length} ${dict.library.countLabel}`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={lang === 'uk' ? 'Імпорт та експорт' : lang === 'ru' ? 'Импорт и экспорт' : 'Import & Export'}
            onClick={() => setImportOpen(true)}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <Upload className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>

          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.nav.openSwitcher}
            onClick={onOpenSwitcher}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <LayoutGrid className="w-[17px] h-[17px]" strokeWidth={1.9} aria-hidden="true" />
          </LiquidButton>

          <LiquidButton
            variant="primary"
            haptic="medium"
            aria-label={dict.library.addWord}
            onClick={handleOpenCreate}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <Plus className="w-5 h-5" strokeWidth={2.4} aria-hidden="true" />
          </LiquidButton>
        </div>
      </header>

      {/* Personal SRS Dictionary vs 11 Specialized Knowledge Bases */}
      <div className="liquid-segment relative grid grid-cols-2 rounded-2xl p-1 bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)]">
        <div
          aria-hidden="true"
          className="liquid-thumb absolute left-1 top-1 bottom-1 w-[calc(50%-4px)] rounded-xl"
          style={{ transform: `translateX(${mode === 'personal' ? '0%' : '100%'})` }}
        />
        <button
          type="button"
          onClick={() => {
            setMode('personal');
            triggerHaptic('selection');
          }}
          className={`relative z-10 h-9 rounded-xl text-[12.5px] font-semibold cursor-pointer ${
            mode === 'personal' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          {lang === 'uk' ? 'Мій словник' : lang === 'ru' ? 'Мой словарь' : 'My Library'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('bases');
            triggerHaptic('selection');
          }}
          className={`relative z-10 h-9 rounded-xl inline-flex items-center justify-center gap-1.5 text-[12.5px] font-semibold cursor-pointer ${
            mode === 'bases' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>{lang === 'uk' ? 'Бази (11)' : lang === 'ru' ? 'Базы (11)' : 'Bases (11)'}</span>
        </button>
      </div>

      {/* Search + Filter Toggle */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[17px] h-[17px] text-[var(--ink-muted)]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.library.searchPlaceholder}
            aria-label={dict.library.searchPlaceholder}
            className="liquid-input h-11 w-full rounded-2xl pl-10 pr-10 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          />
          {search && (
            <button
              type="button"
              aria-label={dict.library.clearSearch}
              onClick={() => {
                setSearch('');
                triggerHaptic('light');
              }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <LiquidButton
          variant={filtersOpen || activeAdvancedCount > 0 ? 'primary' : 'glass'}
          haptic="light"
          aria-expanded={filtersOpen}
          aria-label={dict.library.filterButton}
          onClick={() => setFiltersOpen((prev) => !prev)}
          className="h-11 min-w-11 rounded-2xl px-3 shrink-0"
        >
          <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          {activeAdvancedCount > 0 && (
            <span className="text-[12px] font-bold tabular-nums">{activeAdvancedCount}</span>
          )}
        </LiquidButton>
      </div>

      {/* Collapsible CEFR & Kind Filter Panel */}
      {filtersOpen && (
        <section
          aria-label={dict.library.filterTitle}
          className="liquid-glass-panel glass-swap-in rounded-[24px] p-3.5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {dict.library.filterTitle}
            </span>
            {(activeAdvancedCount > 0 || sectionTab !== 'all' || search) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[12px] font-medium text-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
              >
                {dict.library.resetFilters}
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">
              {dict.library.cefrLabel}
            </span>
            <div className="no-scrollbar chip-scroll-fade flex items-center gap-1.5 overflow-x-auto pr-4 pb-0.5">
              {CEFR_FILTERS.map((level) => (
                <LiquidButton
                  key={level}
                  variant={cefrFilter === level ? 'primary' : 'glass'}
                  haptic="selection"
                  onClick={() => setCefrFilter(level)}
                  className="h-8 rounded-xl px-2.5 text-[12px] font-semibold tabular-nums shrink-0"
                >
                  {level === 'all' ? dict.library.all : level}
                </LiquidButton>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">
              {dict.library.kindLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {KIND_FILTERS.map((kind) => (
                <LiquidButton
                  key={kind}
                  variant={kindFilter === kind ? 'primary' : 'glass'}
                  haptic="selection"
                  onClick={() => setKindFilter(kind)}
                  className="h-8 rounded-xl px-2.5 text-[12px] font-medium"
                >
                  {kind === 'all' ? dict.library.all : dict.library.kinds[kind]}
                </LiquidButton>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Scrollable Dictionary Sections (Personal) or 11 Specialized Bases */}
      {mode === 'personal' ? (
        <div
          role="tablist"
          aria-label={dict.library.fields.status}
          className="no-scrollbar chip-scroll-fade flex items-center gap-1.5 overflow-x-auto pr-4 pb-0.5"
        >
          {tabDefs.map((tab) => {
            const active = sectionTab === tab.key;
            return (
              <LiquidButton
                key={tab.key}
                role="tab"
                aria-selected={active}
                variant={active ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setSectionTab(tab.key)}
                className="h-9 rounded-full px-3 text-[12px] font-semibold whitespace-nowrap tabular-nums shrink-0"
              >
                {tab.label} · {tab.count}
              </LiquidButton>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="no-scrollbar chip-scroll-fade flex items-center gap-1.5 overflow-x-auto pr-4 pb-0.5">
            {LEXICON_BASES.map((base) => (
              <LiquidButton
                key={base.key}
                variant={baseCategory === base.key ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setBaseCategory(base.key)}
                className="h-9 rounded-full px-3 text-[11.5px] font-semibold whitespace-nowrap shrink-0"
              >
                {base.label[lang]}
              </LiquidButton>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="no-scrollbar chip-scroll-fade flex items-center gap-1 overflow-x-auto pr-4">
              {CEFR_FILTERS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setBaseCefr(lvl);
                    triggerHaptic('selection');
                  }}
                  className={`h-7 rounded-lg px-2 text-[10.5px] font-bold cursor-pointer shrink-0 ${
                    baseCefr === lvl
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-muted)]'
                  }`}
                >
                  {lvl === 'all' ? dict.library.all : lvl}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums shrink-0">
              {baseTotal}
            </span>
          </div>
        </div>
      )}

      {speechNotice && (
        <div
          role="status"
          className="liquid-glass-panel rounded-2xl px-3.5 py-2.5 text-[12.5px] text-[var(--ink-secondary)] flex items-center justify-between gap-2"
        >
          <span>{dict.library.speechUnavailable}</span>
          <button
            type="button"
            aria-label={dict.settings.close}
            onClick={() => setSpeechNotice(false)}
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer p-1"
          >
            <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Vocabulary Cards List (Personal SRS or Specialized SQLite Bases) */}
      {mode === 'bases' ? (
        baseLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-[13px] text-[var(--ink-muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>…</span>
          </div>
        ) : baseItems.length === 0 ? (
          <div className="liquid-glass-panel rounded-[26px] p-6 text-center text-[14px] text-[var(--ink-secondary)]">
            {dict.library.emptyTitle}
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {baseItems.map((item) => {
              const saved = personalEnglishSet.has(item.english.trim().toLowerCase());
              const note = item.usageNote[lang];
              const mistake = item.commonMistake?.[lang];
              return (
                <li
                  key={item.id}
                  className="liquid-glass-panel rounded-[24px] p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-[16.5px] font-bold text-[var(--ink-primary)] leading-snug">
                          {item.english}
                        </span>
                        <span className="rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-bold">
                          {item.cefr}
                        </span>
                      </div>
                      {item.ipa && (
                        <span className="font-mono text-[11.5px] text-[var(--ink-muted)]">
                          {item.ipa}
                        </span>
                      )}
                      <span className="text-[13.5px] font-medium text-[var(--ink-secondary)] leading-snug">
                        {lang === 'uk'
                          ? item.translationUk || item.translationRu
                          : lang === 'ru'
                          ? item.translationRu || item.translationUk
                          : `${item.translationRu} · ${item.translationUk}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`${dict.library.speak}: ${item.english}`}
                        onClick={() => handleSpeak(item.english)}
                        className="h-9 w-9 rounded-full bg-[var(--glass-bg-subtle)] text-[var(--ink-secondary)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={saved}
                        aria-label="Save to dictionary"
                        onClick={() => {
                          saveEntry({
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
                          });
                          triggerHaptic('success');
                        }}
                        className={`h-9 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                          saved
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-[var(--accent-primary)] text-white'
                        }`}
                      >
                        {saved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {item.exampleEn && (
                    <div className="rounded-xl bg-[var(--glass-bg-subtle)] px-3 py-2 text-[12.5px] leading-snug">
                      <p className="text-[var(--ink-primary)] font-medium">{item.exampleEn}</p>
                      {lang !== 'en' && (item.exampleRu || item.exampleUk) && (
                        <p className="text-[var(--ink-muted)] text-[11.5px] mt-0.5">
                          {lang === 'uk' ? item.exampleUk : item.exampleRu}
                        </p>
                      )}
                    </div>
                  )}

                  {(item.wordForms.length > 0 ||
                    item.collocations.length > 0 ||
                    item.synonyms.length > 0 ||
                    item.antonyms.length > 0 ||
                    note ||
                    mistake) && (
                    <div className="flex flex-col gap-1 text-[11.5px] leading-snug px-0.5">
                      {item.wordForms.length > 0 && (
                        <p className="text-[var(--ink-secondary)]">
                          <strong>{lang === 'uk' ? 'Форми:' : lang === 'ru' ? 'Формы:' : 'Forms:'}</strong>{' '}
                          {item.wordForms.join(' · ')}
                        </p>
                      )}
                      {item.collocations.length > 0 && (
                        <p className="text-[var(--ink-secondary)]">
                          <strong>{lang === 'uk' ? 'Сполуки:' : lang === 'ru' ? 'Сочетания:' : 'Collocations:'}</strong>{' '}
                          {item.collocations.join(', ')}
                        </p>
                      )}
                      {item.synonyms.length > 0 && (
                        <p className="text-[var(--ink-secondary)]">
                          <strong>{lang === 'uk' ? 'Синоніми:' : lang === 'ru' ? 'Синонимы:' : 'Synonyms:'}</strong>{' '}
                          {item.synonyms.join(', ')}
                        </p>
                      )}
                      {item.antonyms.length > 0 && (
                        <p className="text-[var(--ink-secondary)]">
                          <strong>{lang === 'uk' ? 'Антоніми:' : lang === 'ru' ? 'Антонимы:' : 'Antonyms:'}</strong>{' '}
                          {item.antonyms.join(', ')}
                        </p>
                      )}
                      {note && <p className="text-[var(--ink-muted)] italic">{note}</p>}
                      {mistake && (
                        <p className="text-rose-600 dark:text-rose-300 font-medium">
                          ✗ {mistake}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )
      ) : filteredEntries.length === 0 ? (
        <div className="liquid-glass-panel rounded-[28px] p-7 flex flex-col items-center text-center gap-3 mt-2">
          <p className="text-[15px] font-medium text-[var(--ink-secondary)]">
            {dict.library.emptyTitle}
          </p>
          <LiquidButton
            variant="glass"
            haptic="light"
            onClick={handleResetFilters}
            className="h-11 rounded-2xl px-5 text-[14px] font-semibold"
          >
            {dict.library.emptyAction}
          </LiquidButton>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredEntries.slice(0, displayLimit).map((entry) => (
              <li key={entry.id}>
                <div className="liquid-glass-panel w-full rounded-[24px] p-3.5 pl-4 flex items-center justify-between gap-2 transition-transform duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedId(entry.id);
                    }}
                    className="flex flex-col gap-0.5 min-w-0 flex-1 text-left cursor-pointer active:opacity-80"
                  >
                    <span className="font-display text-[17px] leading-[1.22] font-semibold tracking-[-0.015em] text-[var(--ink-primary)] truncate">
                      {entry.english}
                    </span>
                    <span className="text-[13.5px] leading-[1.35] text-[var(--ink-secondary)] truncate">
                      {formatTranslation(entry)}
                    </span>
                    <span className="text-[11.5px] leading-[1.3] text-[var(--ink-muted)] truncate tabular-nums mt-0.5">
                      {entry.ipa ? <span className="font-mono">{entry.ipa} · </span> : null}
                      {entry.cefr} · {dict.library.kinds[entry.kind]} ·{' '}
                      {dict.library.statuses[entry.status]}
                    </span>
                  </button>

                  <div className="relative z-10 flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={lang === 'uk' ? 'Обране' : lang === 'ru' ? 'В избранное' : 'Favorite'}
                      aria-pressed={Boolean(entry.isFavorite)}
                      onClick={() => {
                        toggleFavorite(entry.id);
                        triggerHaptic('selection');
                      }}
                      className="h-9 w-9 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-amber-500 cursor-pointer active:scale-90 transition-transform"
                    >
                      <Star
                        className={`w-[17px] h-[17px] ${entry.isFavorite ? 'text-amber-500 fill-amber-400' : ''}`}
                        strokeWidth={2}
                      />
                    </button>
                    <LiquidButton
                      variant="subtle"
                      haptic="light"
                      aria-label={`${dict.library.speak}: ${entry.english}`}
                      onClick={() => handleSpeak(entry.english)}
                      className="h-10 w-10 rounded-full p-0 shrink-0"
                    >
                      <Volume2 className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
                    </LiquidButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {filteredEntries.length > displayLimit && (
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => setDisplayLimit((prev) => prev + 120)}
              className="h-11 w-full rounded-2xl text-[13.5px] font-semibold tabular-nums"
            >
              {lang === 'uk'
                ? `Показати ще (${filteredEntries.length - displayLimit})`
                : lang === 'ru'
                ? `Показать ещё (${filteredEntries.length - displayLimit})`
                : `Show more (${filteredEntries.length - displayLimit})`}
            </LiquidButton>
          )}
        </>
      )}

      {/* Detail Bottom Sheet */}
      <VocabDetailSheet
        entry={selectedEntry}
        onClose={() => setSelectedId(null)}
        onEdit={handleOpenEdit}
      />

      {/* Add / Edit Bottom Sheet */}
      <VocabEditorSheet
        open={editorOpen}
        entryToEdit={editingEntry}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          setEditorOpen(false);
          setEditingEntry(null);
        }}
      />

      {/* Unlimited File / Notes Import & Export Sheet */}
      <ImportWordsSheet open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
