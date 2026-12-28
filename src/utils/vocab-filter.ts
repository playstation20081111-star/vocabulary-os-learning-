import type { CefrLevel, EntryKind, SrsStatus, VocabEntry } from '../contracts/models';

export interface VocabFilterOptions {
  search: string;
  status: SrsStatus | 'all';
  cefr: CefrLevel | 'all';
  kind: EntryKind | 'all';
}

export function filterVocabEntries(
  entries: VocabEntry[],
  options: VocabFilterOptions
): VocabEntry[] {
  const query = options.search.trim().toLowerCase();

  return entries.filter((entry) => {
    if (options.status !== 'all' && entry.status !== options.status) return false;
    if (options.cefr !== 'all' && entry.cefr !== options.cefr) return false;
    if (options.kind !== 'all' && entry.kind !== options.kind) return false;

    if (!query) return true;
    const haystack = [
      entry.english,
      entry.translationRu,
      entry.translationUk,
      entry.ipa,
      entry.exampleEn,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function countDueEntries(entries: VocabEntry[]): number {
  return entries.filter((e) => e.status === 'review' || e.status === 'learning').length;
}

export function countMasteredEntries(entries: VocabEntry[]): number {
  return entries.filter((e) => e.status === 'mastered').length;
}

export function validateVocabDraft(input: {
  english: string;
  translationRu: string;
  translationUk: string;
}): 'english_required' | 'translation_required' | null {
  if (!input.english.trim()) return 'english_required';
  if (!input.translationRu.trim() && !input.translationUk.trim()) return 'translation_required';
  return null;
}
