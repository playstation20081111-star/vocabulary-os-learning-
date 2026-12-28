export interface SubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

export const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
export const ALLOWED_AUDIO_MIMES = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
]);
export const ALLOWED_SUBTITLE_MIMES = new Set([
  'text/vtt',
  'application/x-subrip',
  'text/plain',
  'text/srt',
]);

export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_SUBTITLE_BYTES = 2 * 1024 * 1024; // 2 MB

export function sanitizeFilename(name: string): string {
  const base = name.replace(/[/\\]+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '_');
  const trimmed = base.replace(/^\.+/, '').slice(0, 96);
  return trimmed || 'asset';
}

export function isSrtContent(content: string): boolean {
  const trimmed = content.trim();
  if (/^WEBVTT/i.test(trimmed)) return false;
  return /\d{2}:\d{2}:\d{2},\d{3}\s*-->\s*\d{2}:\d{2}:\d{2},\d{3}/.test(trimmed);
}

export function srtToVtt(srt: string): string {
  const normalized = srt.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return 'WEBVTT\n';
  if (/^WEBVTT/i.test(normalized)) {
    return `${normalized}\n`;
  }
  const converted = normalized.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})(\s*-->\s*)(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    '$1.$2$3$4.$5'
  );
  return `WEBVTT\n\n${converted}\n`;
}

export function normalizeTimestampToSec(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? 0;
}

export function parseVttCues(vttOrSrt: string): SubtitleCue[] {
  const vtt = srtToVtt(vttOrSrt);
  const blocks = vtt.replace(/^WEBVTT[^\n]*\n*/i, '').split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx < 0) continue;
    const [rawStart, rawEndPart] = lines[arrowIdx].split('-->');
    if (!rawStart || !rawEndPart) continue;
    const rawEnd = rawEndPart.trim().split(/\s+/)[0];
    const text = lines
      .slice(arrowIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!text) continue;
    const startSec = normalizeTimestampToSec(rawStart);
    const endSec = normalizeTimestampToSec(rawEnd);
    if (endSec >= startSec) {
      cues.push({ startSec, endSec, text });
    }
  }
  return cues;
}

export function extensionForMime(mimeType: string): string {
  const clean = mimeType.toLowerCase().split(';')[0].trim();
  switch (clean) {
    case 'video/mp4':
      return '.mp4';
    case 'video/webm':
      return '.webm';
    case 'video/quicktime':
      return '.mov';
    case 'audio/wav':
    case 'audio/x-wav':
      return '.wav';
    case 'audio/mpeg':
    case 'audio/mp3':
      return '.mp3';
    case 'audio/ogg':
      return '.ogg';
    case 'audio/webm':
      return '.webm';
    case 'audio/mp4':
      return '.m4a';
    case 'text/vtt':
      return '.vtt';
    case 'application/x-subrip':
    case 'text/srt':
      return '.srt';
    default:
      return '.bin';
  }
}

export function normalizeMediaMime(mimeType: string): string {
  const clean = mimeType.toLowerCase().split(';')[0].trim();
  if (clean === 'audio/mp3') return 'audio/mpeg';
  if (clean === 'audio/x-wav' || clean === 'audio/wave') return 'audio/wav';
  if (clean === 'text/srt' || clean === 'application/x-subrip') return 'text/vtt';
  return clean;
}
