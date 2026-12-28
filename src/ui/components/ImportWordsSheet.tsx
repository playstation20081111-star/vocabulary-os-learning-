import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileUp, Loader2, Sparkles, Upload, X } from 'lucide-react';
import type { SrsStatus } from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { enrichBatchViaApi } from '../../app/vocab-api';
import { useVocabulary, type SaveVocabInput } from '../../app/VocabularyContext';
import { triggerHaptic } from '../../utils/haptics';
import {
  exportEntriesToCsv,
  extractNotesHtmlTableText,
  parseVocabImportText,
} from '../../utils/vocab-import';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';

const STATUS_OPTIONS: SrsStatus[] = ['new', 'learning', 'review', 'mastered'];

interface ImportWordsSheetProps {
  open: boolean;
  onClose: () => void;
}

export function ImportWordsSheet({ open, onClose }: ImportWordsSheetProps) {
  const { preferences } = useAuth();
  const { dict } = useI18n();
  const { entries, bulkImportEntries } = useVocabulary();
  const lang = preferences.uiLanguage;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState('');
  const [targetStatus, setTargetStatus] = useState<SrsStatus>('new');
  const [autoEnrich, setAutoEnrich] = useState(true);
  const [importing, setImporting] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedItems = useMemo(() => parseVocabImportText(rawText), [rawText]);
  const existingKeys = useMemo(
    () => new Set(entries.map((e) => e.english.trim().toLowerCase())),
    [entries]
  );
  const newCount = useMemo(
    () => parsedItems.filter((item) => !existingKeys.has(item.english.toLowerCase())).length,
    [parsedItems, existingKeys]
  );

  if (!open) return null;

  const t = {
    title: lang === 'uk' ? 'Імпорт та експорт' : lang === 'ru' ? 'Импорт и экспорт' : 'Import & Export',
    uploadBtn: lang === 'uk' ? 'Завантажити файл (.txt / .csv / .json / .md)' : lang === 'ru' ? 'Загрузить файл (.txt / .csv / .json / .md)' : 'Upload file (.txt / .csv / .json / .md)',
    pasteLabel: lang === 'uk' ? 'Або вставте таблицю з Нотаток, список чи текст' : lang === 'ru' ? 'Или вставьте таблицу из Заметок, список или текст' : 'Or paste a table from Notes, word list, or text',
    placeholder: 'resilient - устойчивый\nbreakthrough — прорыв\nnuance /ˈnjuːɑːns/\n\nOr paste an Apple Notes / Markdown table...',
    found: lang === 'uk' ? 'Знайдено' : lang === 'ru' ? 'Найдено' : 'Detected',
    newLabel: lang === 'uk' ? 'нових' : lang === 'ru' ? 'новых' : 'new',
    previewLabel: lang === 'uk' ? 'Перевірка розпізнавання:' : lang === 'ru' ? 'Проверка распознавания:' : 'Recognition preview:',
    noTranslationTag: lang === 'uk' ? 'без перекладу' : lang === 'ru' ? 'без перевода' : 'no translation',
    enrichSkippedNote:
      lang === 'uk'
        ? 'автопереклад тимчасово недоступний — слова збережено з нотаток'
        : lang === 'ru'
        ? 'автоперевод временно недоступен — слова сохранены из заметок'
        : 'auto-translate unavailable — saved parsed words directly',
    folder: lang === 'uk' ? 'Розділ для імпорту' : lang === 'ru' ? 'Раздел для импорта' : 'Destination section',
    enrichLabel: lang === 'uk' ? 'Автопереклад + IPA для слів без перекладу' : lang === 'ru' ? 'Автоперевод + IPA для слов без перевода' : 'Auto-translate + IPA for missing fields',
    importBtn: lang === 'uk' ? 'Імпортувати слова' : lang === 'ru' ? 'Импортировать слова' : 'Import words',
    exportTitle: lang === 'uk' ? 'Експорт вашого словника' : lang === 'ru' ? 'Экспорт вашего словаря' : 'Export your dictionary',
    addedPrefix: lang === 'uk' ? 'Додано слів:' : lang === 'ru' ? 'Добавлено слов:' : 'Added:',
    skippedSuffix: lang === 'uk' ? 'дублів пропущено' : lang === 'ru' ? 'дублей пропущено' : 'duplicates skipped',
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setResultMsg(null);
    try {
      const text = await file.text();
      setRawText((prev) => (prev.trim() ? `${prev}\n${text}` : text));
      triggerHaptic('light');
    } catch {
      setErrorMsg('Could not read file.');
    } finally {
      event.target.value = '';
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = event.clipboardData?.getData('text/html');
    if (!html) return;
    const tableText = extractNotesHtmlTableText(html);
    if (!tableText) return;

    event.preventDefault();
    const target = event.currentTarget;
    const start = target.selectionStart ?? rawText.length;
    const end = target.selectionEnd ?? rawText.length;
    const next = `${rawText.slice(0, start)}${tableText}${rawText.slice(end)}`;
    setRawText(next);
    setErrorMsg(null);
    setResultMsg(null);
    triggerHaptic('selection');
  };

  const handleRunImport = async () => {
    if (parsedItems.length === 0 || importing) return;
    setImporting(true);
    setErrorMsg(null);
    setResultMsg(null);

    try {
      const candidates = parsedItems.filter((item) => !existingKeys.has(item.english.toLowerCase()));
      const enrichedMap = new Map<string, Partial<SaveVocabInput>>();
      let enrichFallbackUsed = false;

      if (autoEnrich) {
        const missing = candidates
          .filter((item) => !item.translationRu && !item.translationUk)
          .map((item) => item.english);

        const CHUNK = 25;
        for (let i = 0; i < missing.length; i += CHUNK) {
          const slice = missing.slice(i, i + CHUNK);
          setProgressLabel(`${Math.min(i + CHUNK, missing.length)} / ${missing.length}`);
          try {
            const enriched = await enrichBatchViaApi(slice, preferences.accent);
            enriched.forEach((row) => {
              enrichedMap.set(row.english.toLowerCase(), {
                translationRu: row.translationRu,
                translationUk: row.translationUk,
                ipa: row.ipa,
                cefr: row.cefr,
                kind: row.kind,
                pos: row.pos,
                exampleEn: row.exampleEn,
                exampleRu: row.exampleRu,
                exampleUk: row.exampleUk,
              });
            });
          } catch {
            enrichFallbackUsed = true;
            break;
          }
        }
      }

      const toSave: SaveVocabInput[] = candidates.map((item) => {
        const patch = enrichedMap.get(item.english.toLowerCase());
        return {
          english: item.english,
          translationRu: item.translationRu || patch?.translationRu || '',
          translationUk: item.translationUk || patch?.translationUk || '',
          ipa: item.ipa || patch?.ipa || '',
          cefr: item.cefr || patch?.cefr || 'B1',
          kind: item.kind || patch?.kind || 'word',
          pos: item.pos || patch?.pos || 'other',
          exampleEn: item.exampleEn || patch?.exampleEn || '',
          exampleRu: patch?.exampleRu || '',
          exampleUk: patch?.exampleUk || '',
          status: targetStatus,
          source: 'import',
        };
      });

      const res = bulkImportEntries(toSave, targetStatus);
      const totalSkipped = parsedItems.length - candidates.length + res.skippedCount;
      const baseMsg = `${t.addedPrefix} ${res.addedCount} · ${totalSkipped} ${t.skippedSuffix}`;
      setResultMsg(enrichFallbackUsed ? `${baseMsg} (${t.enrichSkippedNote})` : baseMsg);
      setRawText('');
      triggerHaptic('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Import failed.';
      setErrorMsg(msg);
      triggerHaptic('error');
    } finally {
      setImporting(false);
      setProgressLabel('');
    }
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    triggerHaptic('light');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[10px] p-3 sm:p-6 pb-[max(env(safe-area-inset-bottom),16px)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-swap-in w-full max-w-[402px] sm:max-w-[500px] max-h-[88dvh] rounded-[32px] p-5 flex flex-col gap-3.5 overflow-y-auto overscroll-contain bg-white/95 dark:bg-[#141e30]/95 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[20px] font-bold text-[var(--ink-primary)]">
            {t.title}
          </h2>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.settings.close}
            onClick={onClose}
            className="h-10 w-10 rounded-full p-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} />
          </LiquidButton>
        </div>

        {/* File upload */}
        <LiquidButton
          variant="glass"
          haptic="light"
          onClick={() => fileInputRef.current?.click()}
          className="h-12 w-full rounded-2xl text-[13px] font-semibold"
        >
          <FileUp className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>{t.uploadBtn}</span>
        </LiquidButton>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.csv,.tsv,.md,.json,text/plain,text/csv,application/json"
          onChange={handleFileSelected}
          className="hidden"
        />

        {/* Paste notes / text */}
        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {t.pasteLabel}
            </span>
            {parsedItems.length > 0 && (
              <span className="text-[11.5px] font-bold text-[var(--accent-primary)] tabular-nums">
                {t.found}: {parsedItems.length} ({newCount} {t.newLabel})
              </span>
            )}
          </div>
          <textarea
            value={rawText}
            onPaste={handlePaste}
            onChange={(e) => {
              setRawText(e.target.value);
              setErrorMsg(null);
              setResultMsg(null);
            }}
            rows={5}
            placeholder={t.placeholder}
            className="liquid-input w-full rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-[1.45] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-y"
          />
        </label>

        {/* Live preview of parsed word pairs */}
        {parsedItems.length > 0 && (
          <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3 py-2 flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
              {t.previewLabel}
            </span>
            {parsedItems.slice(0, 3).map((item) => {
              const translation =
                (lang === 'uk'
                  ? item.translationUk || item.translationRu
                  : item.translationRu || item.translationUk) || t.noTranslationTag;
              return (
                <div
                  key={item.english}
                  className="flex items-baseline justify-between gap-2 text-[12px] leading-snug"
                >
                  <span className="font-semibold text-[var(--ink-primary)] truncate">
                    {item.english}
                    {item.ipa ? (
                      <span className="ml-1.5 font-mono text-[11px] font-normal text-[var(--ink-muted)]">
                        {item.ipa}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[var(--ink-secondary)] truncate text-right max-w-[52%]">
                    {translation}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Destination section */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-[var(--ink-secondary)]">{t.folder}</span>
          <div className="grid grid-cols-2 gap-1.5">
            {STATUS_OPTIONS.map((st) => (
              <LiquidButton
                key={st}
                variant={targetStatus === st ? 'primary' : 'glass'}
                haptic="selection"
                onClick={() => setTargetStatus(st)}
                className="h-9 rounded-xl text-[12px] font-semibold"
              >
                {dict.library.statuses[st]}
              </LiquidButton>
            ))}
          </div>
        </div>

        {/* Auto-translate + IPA toggle */}
        <button
          type="button"
          onClick={() => setAutoEnrich((v) => !v)}
          className={`w-full rounded-2xl p-3 border flex items-center justify-between gap-2 text-left cursor-pointer ${
            autoEnrich
              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--ink-primary)]'
              : 'bg-[var(--glass-bg-subtle)] border-[var(--divider-hairline)] text-[var(--ink-secondary)]'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold">
            <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>{t.enrichLabel}</span>
          </span>
          <span className="text-[11px] font-bold">{autoEnrich ? 'ON' : 'OFF'}</span>
        </button>

        {errorMsg && (
          <p role="alert" className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </p>
        )}
        {resultMsg && (
          <p role="status" className="text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
            ✓ {resultMsg}
          </p>
        )}

        <LiquidButton
          variant="primary"
          haptic="medium"
          disabled={newCount === 0 || importing}
          onClick={handleRunImport}
          className="h-12 w-full rounded-2xl text-[14.5px] font-semibold"
        >
          {importing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{progressLabel || '...'}</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              <span>
                {t.importBtn} {newCount > 0 ? `(${newCount})` : ''}
              </span>
            </>
          )}
        </LiquidButton>

        {/* Export section */}
        <div className="pt-2 border-t border-[var(--divider-hairline)] flex flex-col gap-2">
          <span className="text-[12px] font-medium text-[var(--ink-muted)]">{t.exportTitle}</span>
          <div className="grid grid-cols-2 gap-2">
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() =>
                triggerDownload(
                  exportEntriesToCsv(entries),
                  'aura-english-dictionary.csv',
                  'text/csv;charset=utf-8'
                )
              }
              className="h-10 rounded-xl text-[12.5px] font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV ({entries.length})</span>
            </LiquidButton>
            <LiquidButton
              variant="glass"
              haptic="light"
              onClick={() =>
                triggerDownload(
                  JSON.stringify(entries, null, 2),
                  'aura-english-dictionary.json',
                  'application/json;charset=utf-8'
                )
              }
              className="h-10 rounded-xl text-[12.5px] font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON ({entries.length})</span>
            </LiquidButton>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
