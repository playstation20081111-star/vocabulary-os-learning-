import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, Trash2, Volume2, X } from 'lucide-react';
import type { SrsStatus, VocabEntry } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { speakEnglish } from '../../app/speech';
import { useVocabulary } from '../../app/VocabularyContext';
import { triggerHaptic } from '../../utils/haptics';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';

const STATUS_ORDER: SrsStatus[] = ['new', 'learning', 'review', 'mastered'];

interface VocabDetailSheetProps {
  entry: VocabEntry | null;
  onClose: () => void;
  onEdit: (entry: VocabEntry) => void;
}

export function VocabDetailSheet({ entry, onClose, onEdit }: VocabDetailSheetProps) {
  const { preferences } = useAuth();
  const { dict } = useI18n();
  const { updateStatus, deleteEntry } = useVocabulary();

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [speechNotice, setSpeechNotice] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setSpeechNotice(false);
  }, [entry?.id]);

  useEffect(() => {
    if (!entry) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  const activeStatusIndex = Math.max(0, STATUS_ORDER.indexOf(entry.status));
  const accentLabel =
    preferences.accent === 'en-GB' ? dict.settings.accentUk : dict.settings.accentUs;

  const localizedExample =
    preferences.uiLanguage === 'ru'
      ? entry.exampleRu
      : preferences.uiLanguage === 'uk'
      ? entry.exampleUk
      : '';

  const handleSpeak = () => {
    const ok = speakEnglish(entry.english, preferences.accent);
    if (!ok) {
      setSpeechNotice(true);
      triggerHaptic('error');
    } else {
      setSpeechNotice(false);
      triggerHaptic('light');
    }
  };

  const handleStatusChange = (nextStatus: SrsStatus) => {
    if (nextStatus === entry.status) return;
    updateStatus(entry.id, nextStatus);
    triggerHaptic('selection');
  };

  const handleDeleteConfirm = () => {
    deleteEntry(entry.id);
    triggerHaptic('medium');
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vocab-detail-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/42 backdrop-blur-[8px] p-3 pb-[max(env(safe-area-inset-bottom),16px)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-swap-in w-full max-w-[402px] max-h-[86dvh] rounded-[32px] p-5 flex flex-col gap-4 overflow-y-auto overscroll-contain bg-white/90 dark:bg-[#141e30]/90 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        <div
          aria-hidden="true"
          className="mx-auto h-1.5 w-10 rounded-full bg-[var(--divider-hairline)] shrink-0"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h2
              id="vocab-detail-title"
              className="font-display text-[24px] leading-[1.18] font-bold tracking-[-0.025em] text-[var(--ink-primary)] break-words"
            >
              {entry.english}
            </h2>
            <p className="text-[12.5px] text-[var(--ink-muted)] tabular-nums">
              {entry.ipa ? <span className="font-mono">{entry.ipa} · </span> : null}
              <span>{entry.cefr}</span>
              <span> · {dict.library.kinds[entry.kind]}</span>
            </p>
          </div>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.settings.close}
            onClick={onClose}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
        </div>

        {/* Pronunciation button */}
        <div className="flex flex-col gap-1.5">
          <LiquidButton
            variant="glass"
            haptic="light"
            onClick={handleSpeak}
            className="h-11 w-full rounded-2xl px-4 text-[14px] font-medium"
          >
            <span className="flex w-full items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[var(--ink-primary)]">
                <Volume2 className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
                {dict.library.speak}
              </span>
              <span className="text-[12px] text-[var(--ink-muted)]">{accentLabel}</span>
            </span>
          </LiquidButton>
          {speechNotice && (
            <p className="text-[12px] text-[var(--ink-muted)] px-1">
              {dict.library.speechUnavailable}
            </p>
          )}
        </div>

        {/* Translations */}
        <div className="rounded-2xl border border-[var(--divider-hairline)] bg-[var(--glass-bg-subtle)] px-4 py-3 flex flex-col gap-2.5">
          {entry.translationRu && (
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {dict.library.fields.ru}
              </span>
              <span className="text-[15px] font-semibold text-[var(--ink-primary)]">
                {entry.translationRu}
              </span>
            </div>
          )}
          {entry.translationRu && entry.translationUk && (
            <div className="h-px w-full bg-[var(--divider-hairline)]" />
          )}
          {entry.translationUk && (
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {dict.library.fields.uk}
              </span>
              <span className="text-[15px] font-semibold text-[var(--ink-primary)]">
                {entry.translationUk}
              </span>
            </div>
          )}
        </div>

        {/* Example sentence */}
        {entry.exampleEn && (
          <div className="rounded-2xl border border-[var(--divider-hairline)] bg-[var(--glass-bg-subtle)] px-4 py-3 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">
              {dict.library.fields.example}
            </span>
            <p className="text-[14px] leading-[1.45] font-medium text-[var(--ink-primary)]">
              {entry.exampleEn}
            </p>
            {localizedExample && (
              <p className="text-[13px] leading-[1.4] text-[var(--ink-secondary)]">
                {localizedExample}
              </p>
            )}
          </div>
        )}

        {/* Sliding SRS Status Selector */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
            {dict.library.fields.status}
          </span>
          <div className="liquid-track rounded-2xl p-1">
            <div className="relative grid grid-cols-4 w-full">
              <span
                aria-hidden="true"
                className="liquid-thumb absolute left-0 top-0 bottom-0 rounded-xl"
                style={{
                  width: '25%',
                  transform: `translateX(${activeStatusIndex * 100}%)`,
                }}
              />
              {STATUS_ORDER.map((statusOption) => {
                const active = entry.status === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleStatusChange(statusOption)}
                    className={`relative z-10 h-9 px-1 rounded-xl text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
                      active
                        ? 'text-[var(--ink-primary)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                    }`}
                  >
                    {dict.library.statuses[statusOption]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        {confirmingDelete ? (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => setConfirmingDelete(false)}
              className="h-12 w-full rounded-2xl text-[14px] font-semibold"
            >
              {dict.library.cancel}
            </LiquidButton>
            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={handleDeleteConfirm}
              className="h-12 w-full rounded-2xl text-[14px] font-semibold !bg-rose-600 !border-rose-500/60"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              {dict.library.confirmDelete}
            </LiquidButton>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => onEdit(entry)}
              className="h-12 w-full rounded-2xl text-[14px] font-semibold"
            >
              <Pencil className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              {dict.library.editWord}
            </LiquidButton>
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() => setConfirmingDelete(true)}
              className="h-12 w-full rounded-2xl text-[14px] font-semibold text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              {dict.library.deleteWord}
            </LiquidButton>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
