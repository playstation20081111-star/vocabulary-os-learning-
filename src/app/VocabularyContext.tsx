import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  CefrLevel,
  EntryKind,
  PartOfSpeech,
  SrsStatus,
  VocabEntry,
} from '../contracts/models';
import { STARTER_VOCAB_ENTRIES } from '../data/starter-vocab';
import { countDueEntries, countMasteredEntries } from '../utils/vocab-filter';
import { useAuth } from './AuthContext';
import { emitIslandPulse } from './dynamic-island-bus';
import {
  batchUpsertCloudVocabEntries,
  deleteCloudVocabEntry,
  loadCloudVocabEntries,
  upsertCloudVocabEntry,
} from './firebase';

const LEGACY_STORAGE_KEY = 'aura_english_vocab_v1';

function getUserStorageKey(uid?: string | null): string {
  return uid ? `${LEGACY_STORAGE_KEY}_${uid}` : LEGACY_STORAGE_KEY;
}

function mergeWithStarterSeed(existing: VocabEntry[]): VocabEntry[] {
  const seen = new Set(existing.map((item) => item.english.trim().toLowerCase()));
  const additions = STARTER_VOCAB_ENTRIES.filter(
    (seed) => !seen.has(seed.english.trim().toLowerCase())
  );
  return additions.length > 0 ? [...existing, ...additions] : existing;
}

function loadEntries(uid?: string | null): VocabEntry[] {
  const scopedKey = getUserStorageKey(uid);
  try {
    const raw =
      window.localStorage.getItem(scopedKey) ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return STARTER_VOCAB_ENTRIES;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return mergeWithStarterSeed(parsed as VocabEntry[]);
    }
    return STARTER_VOCAB_ENTRIES;
  } catch {
    return STARTER_VOCAB_ENTRIES;
  }
}

export interface SaveVocabInput {
  id?: string;
  english: string;
  translationRu: string;
  translationUk: string;
  ipa: string;
  kind: EntryKind;
  pos: PartOfSpeech;
  cefr: CefrLevel;
  exampleEn: string;
  exampleRu?: string;
  exampleUk?: string;
  status?: SrsStatus;
  isFavorite?: boolean;
  source?: 'seed' | 'user' | 'import';
}

export interface BulkImportResult {
  addedCount: number;
  skippedCount: number;
}

interface VocabularyContextValue {
  entries: VocabEntry[];
  dueCount: number;
  masteredCount: number;
  saveEntry: (input: SaveVocabInput) => VocabEntry;
  bulkImportEntries: (items: SaveVocabInput[], targetStatus: SrsStatus) => BulkImportResult;
  updateStatus: (id: string, status: SrsStatus) => void;
  toggleFavorite: (id: string) => void;
  deleteEntry: (id: string) => void;
}

const VocabularyContext = createContext<VocabularyContextValue | null>(null);

export function VocabularyProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const isCloudUser = Boolean(user && !user.isGuest);
  const storageKey = getUserStorageKey(uid);

  const [entries, setEntries] = useState<VocabEntry[]>(() => loadEntries(uid));

  // Reload & sync vocabulary when user changes
  useEffect(() => {
    const localList = loadEntries(uid);
    setEntries(localList);

    if (!isCloudUser || !uid) return;

    let cancelled = false;
    void loadCloudVocabEntries(uid)
      .then((cloudList) => {
        if (cancelled) return;
        const byEnglish = new Map<string, VocabEntry>();

        // Cloud overrides starter seed and local entries
        cloudList.forEach((item) => {
          byEnglish.set(item.english.trim().toLowerCase(), item);
        });

        const localCustomToUpload: VocabEntry[] = [];
        localList.forEach((item) => {
          const key = item.english.trim().toLowerCase();
          if (!byEnglish.has(key)) {
            byEnglish.set(key, item);
            if (item.source === 'user' || item.source === 'import') {
              localCustomToUpload.push(item);
            }
          }
        });

        if (localCustomToUpload.length > 0) {
          void batchUpsertCloudVocabEntries(uid, localCustomToUpload).catch(() => undefined);
        }

        const merged = mergeWithStarterSeed(Array.from(byEnglish.values()));
        setEntries(merged);
      })
      .catch((err) => {
        console.error('Vocabulary cloud sync load error:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, isCloudUser]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      // Ignore restricted storage errors
    }
  }, [entries, storageKey]);

  const saveEntry = useCallback(
    (input: SaveVocabInput): VocabEntry => {
      const trimmedEn = input.english.trim();
      const trimmedRu = input.translationRu.trim();
      const trimmedUk = input.translationUk.trim();
      const trimmedIpa = input.ipa.trim();
      const trimmedEx = input.exampleEn.trim();

      if (input.id) {
        let updated: VocabEntry | null = null;
        setEntries((prev) =>
          prev.map((item) => {
            if (item.id !== input.id) return item;
            updated = {
              ...item,
              english: trimmedEn,
              translationRu: trimmedRu,
              translationUk: trimmedUk,
              ipa: trimmedIpa,
              kind: input.kind,
              pos: input.pos,
              cefr: input.cefr,
              exampleEn: trimmedEx,
              exampleRu: input.exampleRu ?? item.exampleRu,
              exampleUk: input.exampleUk ?? item.exampleUk,
              status: input.status ?? item.status,
              isFavorite: input.isFavorite ?? item.isFavorite,
            };
            return updated;
          })
        );
        const resultEntry: VocabEntry = updated ?? {
          id: input.id,
          english: trimmedEn,
          translationRu: trimmedRu,
          translationUk: trimmedUk,
          ipa: trimmedIpa,
          kind: input.kind,
          pos: input.pos,
          cefr: input.cefr,
          status: input.status ?? 'new',
          exampleEn: trimmedEx,
          exampleRu: input.exampleRu ?? '',
          exampleUk: input.exampleUk ?? '',
          createdAt: new Date().toISOString(),
          isFavorite: input.isFavorite ?? false,
          source: input.source ?? 'user',
        };
        if (isCloudUser && uid) {
          void upsertCloudVocabEntry(uid, resultEntry).catch(() => undefined);
        }
        return resultEntry;
      }

      const created: VocabEntry = {
        id: `entry_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        english: trimmedEn,
        translationRu: trimmedRu,
        translationUk: trimmedUk,
        ipa: trimmedIpa,
        kind: input.kind,
        pos: input.pos,
        cefr: input.cefr,
        status: input.status ?? 'new',
        exampleEn: trimmedEx,
        exampleRu: input.exampleRu ?? '',
        exampleUk: input.exampleUk ?? '',
        createdAt: new Date().toISOString(),
        isFavorite: input.isFavorite ?? false,
        source: input.source ?? 'user',
      };
      setEntries((prev) => [created, ...prev]);
      if (isCloudUser && uid) {
        void upsertCloudVocabEntry(uid, created).catch(() => undefined);
      }
      emitIslandPulse({
        kind: 'word',
        title: created.english,
        badge: created.cefr,
        accent: 'emerald',
        durationMs: 2800,
      });
      return created;
    },
    [isCloudUser, uid]
  );

  const bulkImportEntries = useCallback(
    (items: SaveVocabInput[], targetStatus: SrsStatus): BulkImportResult => {
      const seen = new Set(entries.map((e) => e.english.trim().toLowerCase()));
      const newEntries: VocabEntry[] = [];
      let skippedCount = 0;
      const now = new Date().toISOString();

      for (let i = 0; i < items.length; i += 1) {
        const raw = items[i];
        const cleanEn = raw.english.trim();
        const key = cleanEn.toLowerCase();
        if (!cleanEn || seen.has(key)) {
          skippedCount += 1;
          continue;
        }
        seen.add(key);
        newEntries.push({
          id: `imp_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          english: cleanEn,
          translationRu: raw.translationRu.trim(),
          translationUk: raw.translationUk.trim(),
          ipa: raw.ipa.trim(),
          kind: raw.kind,
          pos: raw.pos,
          cefr: raw.cefr,
          status: raw.status ?? targetStatus,
          exampleEn: raw.exampleEn.trim(),
          exampleRu: raw.exampleRu?.trim() ?? '',
          exampleUk: raw.exampleUk?.trim() ?? '',
          createdAt: now,
          isFavorite: false,
          source: 'import',
        });
      }

      if (newEntries.length > 0) {
        setEntries((prev) => [...newEntries, ...prev]);
        if (isCloudUser && uid) {
          void batchUpsertCloudVocabEntries(uid, newEntries).catch(() => undefined);
        }
        emitIslandPulse({
          kind: 'word',
          title: `Импорт: +${newEntries.length}`,
          badge: targetStatus,
          accent: 'emerald',
          durationMs: 3200,
        });
      }
      return { addedCount: newEntries.length, skippedCount };
    },
    [entries, isCloudUser, uid]
  );

  const updateStatus = useCallback(
    (id: string, status: SrsStatus) => {
      let modified: VocabEntry | null = null;
      setEntries((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (status === 'mastered' && item.status !== 'mastered') {
            emitIslandPulse({
              kind: 'word',
              title: `Выучено: ${item.english}`,
              badge: '✓',
              accent: 'emerald',
              durationMs: 3000,
            });
          }
          modified = { ...item, status };
          return modified;
        })
      );
      if (modified && isCloudUser && uid) {
        void upsertCloudVocabEntry(uid, modified).catch(() => undefined);
      }
    },
    [isCloudUser, uid]
  );

  const toggleFavorite = useCallback(
    (id: string) => {
      let modified: VocabEntry | null = null;
      setEntries((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          modified = { ...item, isFavorite: !item.isFavorite };
          return modified;
        })
      );
      if (modified && isCloudUser && uid) {
        void upsertCloudVocabEntry(uid, modified).catch(() => undefined);
      }
    },
    [isCloudUser, uid]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      setEntries((prev) => prev.filter((item) => item.id !== id));
      if (isCloudUser && uid) {
        void deleteCloudVocabEntry(uid, id).catch(() => undefined);
      }
    },
    [isCloudUser, uid]
  );

  const dueCount = useMemo(() => countDueEntries(entries), [entries]);
  const masteredCount = useMemo(() => countMasteredEntries(entries), [entries]);

  const value = useMemo<VocabularyContextValue>(
    () => ({
      entries,
      dueCount,
      masteredCount,
      saveEntry,
      bulkImportEntries,
      updateStatus,
      toggleFavorite,
      deleteEntry,
    }),
    [entries, dueCount, masteredCount, saveEntry, bulkImportEntries, updateStatus, toggleFavorite, deleteEntry]
  );

  return React.createElement(VocabularyContext.Provider, { value }, children);
}

export function useVocabulary(): VocabularyContextValue {
  const ctx = useContext(VocabularyContext);
  if (!ctx) {
    throw new Error('useVocabulary must be used inside VocabularyProvider');
  }
  return ctx;
}
