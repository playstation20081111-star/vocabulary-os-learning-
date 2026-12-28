import type { AccentPreference, CefrLevel, EntryKind, PartOfSpeech } from '../contracts/models';

export interface EnrichedVocabResult {
  english: string;
  translationRu: string;
  translationUk: string;
  ipa: string;
  cefr: CefrLevel;
  kind: EntryKind;
  pos: PartOfSpeech;
  exampleEn: string;
  exampleRu: string;
  exampleUk: string;
}

export async function enrichWordViaApi(
  text: string,
  accent: AccentPreference
): Promise<EnrichedVocabResult> {
  const response = await fetch('/api/enrich-word', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, accent }),
    signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(10000) : undefined,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    entry?: EnrichedVocabResult;
    error?: string;
  };

  if (!response.ok || !payload.entry) {
    throw new Error(payload.error || 'Auto-translation request failed.');
  }

  return payload.entry;
}

export async function enrichBatchViaApi(
  words: string[],
  accent: AccentPreference
): Promise<EnrichedVocabResult[]> {
  const response = await fetch('/api/enrich-batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ words, accent }),
    signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(10000) : undefined,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    entries?: EnrichedVocabResult[];
    error?: string;
  };

  if (!response.ok || !Array.isArray(payload.entries)) {
    throw new Error(payload.error || 'Batch translation request failed.');
  }

  return payload.entries;
}
