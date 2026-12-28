import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Sparkles, X } from 'lucide-react';
import type {
  CefrLevel,
  EntryKind,
  PartOfSpeech,
  SrsStatus,
  VocabEntry,
} from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { enrichWordViaApi } from '../../app/vocab-api';
import { useVocabulary } from '../../app/VocabularyContext';
import { STARTER_VOCAB_ENTRIES } from '../../data/starter-vocab';
import { triggerHaptic } from '../../utils/haptics';
import { validateVocabDraft } from '../../utils/vocab-filter';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';

const CEFR_OPTIONS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const KIND_OPTIONS: EntryKind[] = ['word', 'phrasal_verb', 'idiom', 'collocation', 'sentence'];
const STATUS_OPTIONS: SrsStatus[] = ['new', 'learning', 'review', 'mastered'];

function inferPosFromKind(kind: EntryKind, currentPos?: PartOfSpeech): PartOfSpeech {
  if (currentPos) return currentPos;
  if (kind === 'word') return 'noun';
  if (kind === 'phrasal_verb') return 'verb';
  return 'phrase';
}

interface VocabEditorSheetProps {
  open: boolean;
  entryToEdit: VocabEntry | null;
  onClose: () => void;
  onSaved: (entry: VocabEntry) => void;
}

export function VocabEditorSheet({
  open,
  entryToEdit,
  onClose,
  onSaved,
}: VocabEditorSheetProps) {
  const { preferences } = useAuth();
  const { dict } = useI18n();
  const { saveEntry } = useVocabulary();
  const lang = preferences.uiLanguage;

  const [english, setEnglish] = useState('');
  const [translationRu, setTranslationRu] = useState('');
  const [translationUk, setTranslationUk] = useState('');
  const [ipa, setIpa] = useState('');
  const [cefr, setCefr] = useState<CefrLevel>('B1');
  const [kind, setKind] = useState<EntryKind>('word');
  const [pos, setPos] = useState<PartOfSpeech | undefined>(undefined);
  const [status, setStatus] = useState<SrsStatus>('new');
  const [exampleEn, setExampleEn] = useState('');
  const [autoLoading, setAutoLoading] = useState(false);
  const [autoMessage, setAutoMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<'english_required' | 'translation_required' | null>(
    null
  );

  useEffect(() => {
    if (!open) return;
    if (entryToEdit) {
      setEnglish(entryToEdit.english);
      setTranslationRu(entryToEdit.translationRu);
      setTranslationUk(entryToEdit.translationUk);
      setIpa(entryToEdit.ipa);
      setCefr(entryToEdit.cefr);
      setKind(entryToEdit.kind);
      setPos(entryToEdit.pos);
      setStatus(entryToEdit.status);
      setExampleEn(entryToEdit.exampleEn);
    } else {
      setEnglish('');
      setTranslationRu('');
      setTranslationUk('');
      setIpa('');
      setCefr('B1');
      setKind('word');
      setPos(undefined);
      setStatus('new');
      setExampleEn('');
    }
    setAutoMessage(null);
    setErrorCode(null);
  }, [open, entryToEdit]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleAutoEnrich = async (overrideWord?: string) => {
    const query = (overrideWord ?? english).trim();
    if (!query || autoLoading) return;
    setAutoMessage(null);

    // 1) Instant local match if available
    const localHit = STARTER_VOCAB_ENTRIES.find(
      (item) => item.english.trim().toLowerCase() === query.toLowerCase()
    );
    if (localHit) {
      setTranslationRu(localHit.translationRu);
      setTranslationUk(localHit.translationUk);
      setIpa(localHit.ipa);
      setCefr(localHit.cefr);
      setKind(localHit.kind);
      setPos(localHit.pos);
      setExampleEn(localHit.exampleEn);
      setErrorCode(null);
      setAutoMessage(
        lang === 'uk'
          ? 'Заповнено миттєво (можна редагувати)'
          : lang === 'ru'
          ? 'Заполнено мгновенно (можно изменить)'
          : 'Auto-filled instantly (editable)'
      );
      triggerHaptic('success');
      return;
    }

    // 2) Live server-side Gemini dictionary enrichment
    setAutoLoading(true);
    try {
      const enriched = await enrichWordViaApi(query, preferences.accent);
      setTranslationRu(enriched.translationRu);
      setTranslationUk(enriched.translationUk);
      setIpa(enriched.ipa);
      setCefr(enriched.cefr);
      setKind(enriched.kind);
      setPos(enriched.pos);
      setExampleEn(enriched.exampleEn);
      setErrorCode(null);
      setAutoMessage(
        lang === 'uk'
          ? 'Переклад і транскрипція додані — перевірте за потреби'
          : lang === 'ru'
          ? 'Перевод и транскрипция добавлены — можно отредактировать'
          : 'Translation & IPA added — feel free to edit'
      );
      triggerHaptic('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Auto-fill failed.';
      setAutoMessage(msg);
      triggerHaptic('error');
    } finally {
      setAutoLoading(false);
    }
  };

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateVocabDraft({ english, translationRu, translationUk });
    if (validation) {
      setErrorCode(validation);
      triggerHaptic('error');
      return;
    }

    const saved = saveEntry({
      id: entryToEdit?.id,
      english,
      translationRu,
      translationUk,
      ipa,
      kind,
      pos: inferPosFromKind(kind, pos ?? entryToEdit?.pos),
      cefr,
      exampleEn,
      status,
      source: entryToEdit?.source ?? 'user',
    });
    triggerHaptic('success');
    onSaved(saved);
  };

  const autoBtnLabel = lang === 'uk' ? 'Авто' : lang === 'ru' ? 'Авто' : 'Auto';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vocab-editor-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/42 backdrop-blur-[8px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[86dvh] rounded-[32px] p-5 flex flex-col gap-3.5 bg-white/92 dark:bg-[#141e30]/92 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        <div
          aria-hidden="true"
          className="mx-auto h-1.5 w-10 rounded-full bg-[var(--divider-hairline)] shrink-0"
        />

        <div className="flex items-center justify-between gap-3 shrink-0">
          <h2
            id="vocab-editor-title"
            className="font-display text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            {entryToEdit ? dict.library.editWord : dict.library.addWord}
          </h2>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.settings.close}
            onClick={onClose}
            className="h-10 w-10 rounded-full p-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 min-h-0 flex-1">
          <div className="flex flex-col gap-3 overflow-y-auto overscroll-contain pr-0.5 flex-1">
          {/* English + Auto-translate/IPA */}
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {dict.library.fields.english}
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={english}
                onChange={(e) => {
                  setEnglish(e.target.value);
                  setAutoMessage(null);
                  if (errorCode === 'english_required') setErrorCode(null);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text').trim();
                  if (pasted && !translationRu && !translationUk && pasted.length < 80) {
                    window.setTimeout(() => void handleAutoEnrich(pasted), 60);
                  }
                }}
                placeholder={dict.library.fields.englishPlaceholder}
                autoComplete="off"
                className="liquid-input h-11 flex-1 min-w-0 rounded-2xl px-3.5 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
              <LiquidButton
                variant="primary"
                haptic="medium"
                disabled={!english.trim() || autoLoading}
                onClick={() => void handleAutoEnrich()}
                className="h-11 rounded-2xl px-3 text-[12.5px] font-semibold shrink-0"
              >
                {autoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{autoBtnLabel}</span>
              </LiquidButton>
            </div>
            {autoMessage && (
              <span className="text-[11.5px] font-medium text-[var(--accent-primary)]">
                {autoMessage}
              </span>
            )}
          </label>

          {/* RU & UK Translations */}
          <div className="grid grid-cols-1 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                {dict.library.fields.ru}
              </span>
              <input
                type="text"
                value={translationRu}
                onChange={(e) => {
                  setTranslationRu(e.target.value);
                  if (errorCode === 'translation_required') setErrorCode(null);
                }}
                placeholder={dict.library.fields.ruPlaceholder}
                autoComplete="off"
                className="liquid-input h-11 w-full rounded-2xl px-3.5 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                {dict.library.fields.uk}
              </span>
              <input
                type="text"
                value={translationUk}
                onChange={(e) => {
                  setTranslationUk(e.target.value);
                  if (errorCode === 'translation_required') setErrorCode(null);
                }}
                placeholder={dict.library.fields.ukPlaceholder}
                autoComplete="off"
                className="liquid-input h-11 w-full rounded-2xl px-3.5 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </label>
          </div>

          {/* IPA */}
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {dict.library.fields.ipa}
            </span>
            <input
              type="text"
              value={ipa}
              onChange={(e) => setIpa(e.target.value)}
              placeholder={dict.library.fields.ipaPlaceholder}
              autoComplete="off"
              className="liquid-input h-11 w-full rounded-2xl px-3.5 font-mono text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </label>

          {/* CEFR */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {dict.library.cefrLabel}
            </span>
            <div className="grid grid-cols-6 gap-1.5">
              {CEFR_OPTIONS.map((level) => {
                const active = cefr === level;
                return (
                  <LiquidButton
                    key={level}
                    variant={active ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={active}
                    onClick={() => setCefr(level)}
                    className="h-9 rounded-xl px-0 text-[12px] font-semibold tabular-nums"
                  >
                    {level}
                  </LiquidButton>
                );
              })}
            </div>
          </div>

          {/* Entry Kind */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {dict.library.kindLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {KIND_OPTIONS.map((itemKind) => {
                const active = kind === itemKind;
                return (
                  <LiquidButton
                    key={itemKind}
                    variant={active ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={active}
                    onClick={() => setKind(itemKind)}
                    className="h-9 rounded-xl px-3 text-[12px] font-medium"
                  >
                    {dict.library.kinds[itemKind]}
                  </LiquidButton>
                );
              })}
            </div>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {dict.library.fields.status}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {STATUS_OPTIONS.map((itemStatus) => {
                const active = status === itemStatus;
                return (
                  <LiquidButton
                    key={itemStatus}
                    variant={active ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={active}
                    onClick={() => setStatus(itemStatus)}
                    className="h-9 rounded-xl px-2.5 text-[12px] font-medium"
                  >
                    {dict.library.statuses[itemStatus]}
                  </LiquidButton>
                );
              })}
            </div>
          </div>

          {/* Example sentence */}
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {dict.library.fields.example}
            </span>
            <textarea
              value={exampleEn}
              onChange={(e) => setExampleEn(e.target.value)}
              placeholder={dict.library.fields.examplePlaceholder}
              rows={2}
              className="liquid-input w-full rounded-2xl px-3.5 py-2.5 text-[14px] leading-[1.45] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-none"
            />
          </label>

          {errorCode && (
            <p role="alert" className="text-[13px] font-medium text-rose-600 dark:text-rose-400">
              {dict.library.errors[errorCode]}
            </p>
          )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--divider-hairline)] shrink-0">
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={onClose}
              className="h-12 w-full rounded-2xl text-[14px] font-semibold"
            >
              {dict.library.cancel}
            </LiquidButton>
            <LiquidButton
              type="submit"
              variant="primary"
              haptic="medium"
              className="h-12 w-full rounded-2xl text-[14px] font-semibold"
            >
              {dict.library.saveWord}
            </LiquidButton>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
