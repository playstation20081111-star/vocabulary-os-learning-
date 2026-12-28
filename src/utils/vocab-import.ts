import type { CefrLevel, EntryKind, PartOfSpeech, SrsStatus, VocabEntry } from '../contracts/models';

export interface ParsedImportItem {
  english: string;
  translationRu: string;
  translationUk: string;
  ipa: string;
  cefr?: CefrLevel;
  kind?: EntryKind;
  pos?: PartOfSpeech;
  exampleEn?: string;
}

const VALID_CEFR = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const CYRILLIC_RE = /[а-яёіїєґ]/i;
const LATIN_RE = /[a-z]/i;
const UK_SPECIFIC_RE = /[іїєґ]/i;
const IPA_TOKEN_RE = /(\/[^/\n]{1,64}\/|\[[^\]\n]{1,64}\])/;
const PURE_IPA_RE = /^(\/[^/\n]{1,64}\/|\[[^\]\n]{1,64}\])$/;
const MARKDOWN_DIVIDER_RE = /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?$/;
const INDEX_ONLY_RE = /^(?:№|#|\d{1,5}[.)]?)$/;

const COMMON_STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'was', 'were',
  'from', 'have', 'has', 'had', 'not', 'but', 'all', 'can', 'will', 'one', 'our',
  'out', 'get', 'who', 'use', 'her', 'his', 'him', 'she', 'its', 'they', 'them',
  'their', 'there', 'been', 'into', 'than', 'then', 'only', 'also', 'just', 'like',
]);

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      out.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  out.push(current.trim());
  return out;
}

function splitScriptAwareSingleDash(line: string): string[] | null {
  // Splits "word-перевод" or "перевод-word" only when one side has Latin and the other has Cyrillic,
  // avoiding splitting hyphenated English words like "well-known" or "up-to-date".
  const match = line.match(/^(.+?)\s*[—–\-=→]\s*(.+)$/);
  if (!match) return null;
  const left = match[1].trim();
  const right = match[2].trim();
  if (!left || !right) return null;
  const leftLat = LATIN_RE.test(left);
  const leftCyr = CYRILLIC_RE.test(left);
  const rightLat = LATIN_RE.test(right);
  const rightCyr = CYRILLIC_RE.test(right);
  if ((leftLat && !leftCyr && rightCyr) || (leftCyr && !leftLat && rightLat && !rightCyr)) {
    return [left, right];
  }
  return null;
}

export function splitImportColumns(rawLine: string): string[] {
  const line = rawLine.trim();
  if (!line) return [];

  if (line.includes('\t')) {
    return line
      .split('\t')
      .map((s) => s.trim())
      .filter((s, idx, arr) => s.length > 0 || (idx > 0 && idx < arr.length - 1));
  }

  // Markdown pipe table: "| resilient | устойчивый |"
  if (line.includes('|')) {
    const stripped = line.replace(/^\|/, '').replace(/\|$/, '');
    const parts = stripped.split('|').map((s) => s.trim());
    if (parts.length >= 2) {
      return parts.filter(Boolean);
    }
  }

  if (line.includes(';')) {
    const parts = line.split(';').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) return parts;
  }

  // Explicit arrow / spaced dash / equals separators
  for (const sep of [' => ', ' -> ', ' → ', '=>', '->', '→', ' — ', ' – ', ' - ', ' = ']) {
    if (line.includes(sep)) {
      const parts = line.split(sep).map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 2) return parts;
    }
  }

  // Unspaced em/en dash or script-boundary hyphen ("resilient—устойчивый", "resilient-устойчивый")
  if (line.includes('—') || line.includes('–') || line.includes('-') || line.includes('=')) {
    const parts = splitScriptAwareSingleDash(line);
    if (parts) return parts;
  }

  if (line.includes(': ')) {
    const idx = line.indexOf(': ');
    const left = line.slice(0, idx).trim();
    const right = line.slice(idx + 2).trim();
    if (left && right) return [left, right];
  }

  // Fixed-width / Notes spaces-aligned columns: "resilient     устойчивый"
  if (/\s{2,}/.test(line)) {
    const parts = line.split(/\s{2,}/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.length <= 6) return parts;
  }

  // Quoted or plain CSV
  if (line.includes(',')) {
    const parts = splitCsvLine(line).filter(Boolean);
    if (parts.length >= 2 && parts.length <= 8) return parts;
  }

  return [line];
}

function cleanListMarker(raw: string): string {
  return raw
    .replace(/^(?:\d+[.)\]]\s+|[•\-*–—]\s+)/, '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanEnglishToken(raw: string): string {
  return cleanListMarker(raw)
    .replace(/[;:,]+$/, '')
    .trim();
}

function guessKind(english: string): EntryKind {
  const words = english.split(/\s+/);
  if (words.length >= 5) return 'sentence';
  if (words.length === 2 || words.length === 3) return 'collocation';
  return 'word';
}

interface ColumnRoleMap {
  en?: number;
  ru?: number;
  uk?: number;
  ipa?: number;
  cefr?: number;
  example?: number;
}

function detectHeaderRoles(cols: string[]): ColumnRoleMap | null {
  if (cols.length < 2) return null;
  const roles: ColumnRoleMap = {};
  let headerHits = 0;

  cols.forEach((col, index) => {
    const norm = col.toLowerCase().replace(/[^a-zа-яёіїєґ0-9\s]/gi, '').trim();
    if (!norm) return;
    if (/^(#|№|no|num|номер)$/.test(norm)) {
      headerHits += 1;
    } else if (
      /^(english|word|words|term|phrase|expression|vocabulary|eng|en|слово|слова|фраза|англ|английский|англійська)/.test(
        norm
      )
    ) {
      if (roles.en === undefined) roles.en = index;
      headerHits += 1;
    } else if (
      /^(translationru|ru|rus|russian|перевод|русский|рус|значение|meaning|translation)$/.test(norm)
    ) {
      if (roles.ru === undefined) roles.ru = index;
      headerHits += 1;
    } else if (
      /^(translationuk|uk|ua|ukr|ukrainian|переклад|український|украинский|українська)$/.test(norm)
    ) {
      if (roles.uk === undefined) roles.uk = index;
      headerHits += 1;
    } else if (/^(ipa|transcription|pronunciation|транскрипция|транскрипція|произношение)$/.test(norm)) {
      if (roles.ipa === undefined) roles.ipa = index;
      headerHits += 1;
    } else if (/^(cefr|level|уровень|рівень)$/.test(norm)) {
      if (roles.cefr === undefined) roles.cefr = index;
      headerHits += 1;
    } else if (/^(example|exampleen|sentence|пример|приклад|контекст)$/.test(norm)) {
      if (roles.example === undefined) roles.example = index;
      headerHits += 1;
    }
  });

  if (headerHits >= 2 || (roles.en !== undefined && (roles.ru !== undefined || roles.uk !== undefined))) {
    return roles;
  }
  return null;
}

function isSingleHeaderWord(line: string): boolean {
  const norm = line.toLowerCase().replace(/[^a-zа-яёіїєґ]/gi, '').trim();
  return /^(english|word|words|term|phrase|translation|meaning|ipa|transcription|cefr|level|слово|слова|перевод|переклад|транскрипция|транскрипція|уровень|рівень|английский|англійська)$/.test(
    norm
  );
}

function extractInlineIpa(text: string): { clean: string; ipa: string } {
  const match = text.match(IPA_TOKEN_RE);
  if (!match) return { clean: text.trim(), ipa: '' };
  const candidate = match[1].trim();
  // Avoid matching plain bracketed numbers like [1]
  if (/^\[?\d+\]?$/.test(candidate)) return { clean: text.trim(), ipa: '' };
  const clean = text.replace(match[0], '').replace(/\s+/g, ' ').trim();
  return { clean, ipa: candidate };
}

function isEnglishCandidate(val: string): boolean {
  const cleaned = cleanEnglishToken(val.replace(IPA_TOKEN_RE, ''));
  return cleaned.length >= 2 && LATIN_RE.test(cleaned) && !CYRILLIC_RE.test(cleaned);
}

function isCyrillicCandidate(val: string): boolean {
  return CYRILLIC_RE.test(val);
}

function parseRowColumns(colsInput: string[], headerRoles: ColumnRoleMap | null): ParsedImportItem | null {
  let cols = colsInput.map((c) => c.trim()).filter(Boolean);
  if (cols.length === 0) return null;

  // Header-mapped extraction when explicit headers match this row's column structure
  if (headerRoles && headerRoles.en !== undefined && colsInput.length > headerRoles.en) {
    const rawEn = colsInput[headerRoles.en] ?? '';
    const { clean: enNoIpa, ipa: inlineIpa } = extractInlineIpa(rawEn);
    if (isEnglishCandidate(enNoIpa)) {
      const ru = headerRoles.ru !== undefined ? (colsInput[headerRoles.ru] ?? '').trim() : '';
      const uk = headerRoles.uk !== undefined ? (colsInput[headerRoles.uk] ?? '').trim() : '';
      const ipaCol = headerRoles.ipa !== undefined ? (colsInput[headerRoles.ipa] ?? '').trim() : '';
      const cefrRaw = (headerRoles.cefr !== undefined ? colsInput[headerRoles.cefr] ?? '' : '')
        .trim()
        .toUpperCase() as CefrLevel;
      const exampleEn =
        headerRoles.example !== undefined ? (colsInput[headerRoles.example] ?? '').trim() : undefined;

      return {
        english: enNoIpa,
        translationRu: ru,
        translationUk: uk,
        ipa: ipaCol || inlineIpa,
        cefr: VALID_CEFR.has(cefrRaw) ? cefrRaw : undefined,
        exampleEn: exampleEn || undefined,
      };
    }
  }

  // Strip leading numeric column like "1 | resilient | устойчивый"
  if (cols.length >= 2 && INDEX_ONLY_RE.test(cols[0])) {
    cols = cols.slice(1);
  }
  if (cols.length === 0) return null;

  let ipa = '';
  let cefr: CefrLevel | undefined;
  const remaining: string[] = [];

  for (const col of cols) {
    const upper = col.toUpperCase() as CefrLevel;
    if (PURE_IPA_RE.test(col)) {
      if (!ipa) ipa = col;
    } else if (VALID_CEFR.has(upper)) {
      cefr = upper;
    } else {
      remaining.push(col);
    }
  }

  if (remaining.length === 0) return null;

  // Smart column order detection (supports BOTH "English - Translation" and "Перевод - English"!)
  let enIndex = remaining.findIndex((c) => isEnglishCandidate(c));
  if (enIndex === -1) {
    // Fallback: column containing Latin even if mixed with IPA/symbols
    enIndex = remaining.findIndex((c) => LATIN_RE.test(c) && !CYRILLIC_RE.test(c));
  }
  if (enIndex === -1) {
    enIndex = remaining.findIndex((c) => LATIN_RE.test(c));
  }
  if (enIndex === -1) return null;

  const rawEn = remaining[enIndex];
  const { clean: enWithoutIpa, ipa: inlineIpa } = extractInlineIpa(rawEn);
  if (!ipa && inlineIpa) ipa = inlineIpa;

  const otherCols = remaining.filter((_, idx) => idx !== enIndex);
  let ru = '';
  let uk = '';
  const ruExtras: string[] = [];

  for (const val of otherCols) {
    if (!val) continue;
    const { clean: valClean, ipa: valIpa } = extractInlineIpa(val);
    if (valIpa && !ipa) ipa = valIpa;
    const text = valClean || val;
    if (!text) continue;

    if (CYRILLIC_RE.test(text)) {
      if (UK_SPECIFIC_RE.test(text) && !uk) {
        uk = text;
      } else if (!ru) {
        ru = text;
      } else if (!uk) {
        uk = text;
      } else {
        ruExtras.push(text);
      }
    } else if (!ru && !uk) {
      ru = text;
    }
  }

  if (ruExtras.length > 0) {
    ru = ru ? `${ru}, ${ruExtras.join(', ')}` : ruExtras.join(', ');
  }

  return {
    english: enWithoutIpa,
    translationRu: ru,
    translationUk: uk,
    ipa,
    cefr,
  };
}

/**
 * Parses Apple Notes HTML tables (copied with rich clipboard metadata) into tab-separated text
 * when clipboardData.getData('text/html') contains a <table>.
 */
export function extractNotesHtmlTableText(html: string): string | null {
  if (!html || !/<table[\s>]/i.test(html) || typeof DOMParser === 'undefined') {
    return null;
  }
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));
    if (tables.length === 0) return null;

    const lines: string[] = [];
    for (const table of tables) {
      const rows = Array.from(table.querySelectorAll('tr'));
      for (const row of rows) {
        const cells = Array.from(row.querySelectorAll('th, td'))
          .map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim())
          .filter((val, idx, arr) => val.length > 0 || (idx > 0 && idx < arr.length - 1));
        if (cells.length >= 2) {
          lines.push(cells.join('\t'));
        } else if (cells.length === 1 && cells[0]) {
          lines.push(cells[0]);
        }
      }
    }

    return lines.length > 0 ? lines.join('\n') : null;
  } catch {
    return null;
  }
}

/**
 * Parses unlimited vocabulary entries from JSON exports, Apple Notes / Word / Docs tables
 * (both TSV and vertical multi-line alternating copy-pastes), Markdown tables,
 * "word - translation" / "перевод - word" note lists, CSV, or raw English documents.
 */
export function parseVocabImportText(rawText: string): ParsedImportItem[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const seen = new Set<string>();
  const results: ParsedImportItem[] = [];

  const pushItem = (item: ParsedImportItem) => {
    const cleanEn = cleanEnglishToken(item.english);
    if (!cleanEn || cleanEn.length < 2 || !LATIN_RE.test(cleanEn)) return;
    if (INDEX_ONLY_RE.test(cleanEn)) return;
    const key = cleanEn.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    results.push({
      ...item,
      english: cleanEn,
      translationRu: item.translationRu.trim(),
      translationUk: item.translationUk.trim(),
      ipa: item.ipa.trim(),
      kind: item.kind ?? guessKind(cleanEn),
    });
  };

  // 1) JSON array support (including our own exports)
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown[];
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          if (typeof row === 'string') {
            pushItem({ english: row, translationRu: '', translationUk: '', ipa: '' });
          } else if (row && typeof row === 'object') {
            const obj = row as Record<string, unknown>;
            const en = String(obj.english ?? obj.word ?? obj.term ?? '').trim();
            const ru = String(obj.translationRu ?? obj.ru ?? obj.translation ?? '').trim();
            const uk = String(obj.translationUk ?? obj.uk ?? '').trim();
            const ipa = String(obj.ipa ?? obj.transcription ?? '').trim();
            const cefrRaw = String(obj.cefr ?? '').toUpperCase() as CefrLevel;
            pushItem({
              english: en,
              translationRu: ru,
              translationUk: uk,
              ipa,
              cefr: VALID_CEFR.has(cefrRaw) ? cefrRaw : undefined,
              exampleEn: typeof obj.exampleEn === 'string' ? obj.exampleEn : undefined,
            });
          }
        }
        return results;
      }
    } catch {
      // Fall through to line-by-line parser
    }
  }

  // Filter empty lines and Markdown table horizontal dividers ("| --- | --- |")
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => Boolean(l) && !MARKDOWN_DIVIDER_RE.test(l));

  if (lines.length === 0) return [];

  // Check if text is a raw English prose paragraph (no structured delimiters & no Cyrillic lines)
  const structuredLines = lines.filter((l) => splitImportColumns(l).length >= 2);
  const hasCyrillic = lines.some((l) => CYRILLIC_RE.test(l));
  const looksLikeProse =
    structuredLines.length === 0 &&
    !hasCyrillic &&
    lines.some((l) => l.split(/\s+/).length >= 10) &&
    lines.length <= Math.max(3, Math.ceil(trimmed.split(/\s+/).length / 10));

  if (looksLikeProse) {
    const tokens = trimmed.match(/[A-Za-z][A-Za-z'’-]{2,}/g) ?? [];
    for (const token of tokens) {
      const lower = token.toLowerCase();
      if (COMMON_STOPWORDS.has(lower)) continue;
      pushItem({ english: lower, translationRu: '', translationUk: '', ipa: '', kind: 'word' });
    }
    return results;
  }

  // Check if there is an explicit header row on row 0
  let headerRoles: ColumnRoleMap | null = null;
  let startIndex = 0;

  if (lines.length >= 2) {
    const firstCols = splitImportColumns(lines[0]);
    const detected = detectHeaderRoles(firstCols);
    if (detected) {
      headerRoles = detected;
      startIndex = 1;
    }
  }

  // Detect whether vertical-pair mode is needed (e.g., Apple Notes copying 2-column table as
  // "resilient\nустойчивый\nbreakthrough\nпрорыв" or "resilient\n[ipa]\nустойчивый")
  let idx = startIndex;
  while (idx < lines.length) {
    const line = lines[idx];

    // Skip standalone header words in vertical copy-pastes like "Word\nПеревод\nresilient\nустойчивый"
    if (isSingleHeaderWord(line)) {
      idx += 1;
      continue;
    }

    // Skip standalone pure index lines like "1" or "1." before a word when copied vertically from a numbered table
    if (INDEX_ONLY_RE.test(line) && idx + 1 < lines.length) {
      idx += 1;
      continue;
    }

    const cols = splitImportColumns(line);

    if (cols.length >= 2) {
      const parsed = parseRowColumns(cols, headerRoles);
      if (parsed) pushItem(parsed);
      idx += 1;
      continue;
    }

    // Single-column line! Check if consecutive lines belong together as one vertical table row:
    const single = cols[0];

    // Case A: English line followed by optional [IPA]/CEFR and/or Cyrillic translation line
    if (isEnglishCandidate(single)) {
      const { clean: enClean, ipa: inlineIpa } = extractInlineIpa(single);
      let ipa = inlineIpa;
      let cefr: CefrLevel | undefined;
      let ru = '';
      let uk = '';
      let step = 1;

      while (idx + step < lines.length && step <= 3) {
        const nextLine = lines[idx + step];
        const nextCols = splitImportColumns(nextLine);
        if (nextCols.length >= 2 || isSingleHeaderWord(nextLine) || INDEX_ONLY_RE.test(nextLine)) {
          break;
        }
        if (PURE_IPA_RE.test(nextLine) && !ipa) {
          ipa = nextLine;
          step += 1;
          continue;
        }
        const upper = nextLine.toUpperCase() as CefrLevel;
        if (VALID_CEFR.has(upper) && !cefr) {
          cefr = upper;
          step += 1;
          continue;
        }
        if (isCyrillicCandidate(nextLine)) {
          if (UK_SPECIFIC_RE.test(nextLine) && !uk) {
            uk = nextLine;
          } else if (!ru) {
            ru = nextLine;
          } else if (!uk && UK_SPECIFIC_RE.test(nextLine)) {
            uk = nextLine;
          } else {
            break;
          }
          step += 1;
          continue;
        }
        // Next line is another English word -> stop pairing
        break;
      }

      pushItem({ english: enClean, translationRu: ru, translationUk: uk, ipa, cefr });
      idx += step;
      continue;
    }

    // Case B: Swapped vertical Notes copy ("устойчивый\nresilient" or "устойчивый\n[ipa]\nresilient")
    if (isCyrillicCandidate(single)) {
      let ru = '';
      let uk = '';
      if (UK_SPECIFIC_RE.test(single)) {
        uk = single;
      } else {
        ru = single;
      }
      let ipa = '';
      let cefr: CefrLevel | undefined;
      let english = '';
      let step = 1;

      while (idx + step < lines.length && step <= 3) {
        const nextLine = lines[idx + step];
        const nextCols = splitImportColumns(nextLine);
        if (nextCols.length >= 2 || isSingleHeaderWord(nextLine) || INDEX_ONLY_RE.test(nextLine)) {
          break;
        }
        if (PURE_IPA_RE.test(nextLine) && !ipa) {
          ipa = nextLine;
          step += 1;
          continue;
        }
        const upper = nextLine.toUpperCase() as CefrLevel;
        if (VALID_CEFR.has(upper) && !cefr) {
          cefr = upper;
          step += 1;
          continue;
        }
        if (isEnglishCandidate(nextLine)) {
          const { clean, ipa: inlineIpa } = extractInlineIpa(nextLine);
          english = clean;
          if (!ipa && inlineIpa) ipa = inlineIpa;
          step += 1;
          break;
        }
        if (isCyrillicCandidate(nextLine) && !uk && UK_SPECIFIC_RE.test(nextLine)) {
          uk = nextLine;
          step += 1;
          continue;
        }
        break;
      }

      if (english) {
        pushItem({ english, translationRu: ru, translationUk: uk, ipa, cefr });
        idx += step;
        continue;
      }
    }

    // Standalone IPA/other line that could not be matched -> advance safely
    idx += 1;
  }

  return results;
}

export function exportEntriesToCsv(entries: VocabEntry[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = ['english', 'translationRu', 'translationUk', 'ipa', 'cefr', 'status', 'exampleEn'].join(',');
  const rows = entries.map((e) =>
    [e.english, e.translationRu, e.translationUk, e.ipa, e.cefr, e.status, e.exampleEn]
      .map((s) => esc(s ?? ''))
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export function statusLabelFallback(status: SrsStatus): SrsStatus {
  return status;
}
