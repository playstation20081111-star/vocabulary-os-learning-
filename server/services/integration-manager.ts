import { GoogleGenAI } from '@google/genai';
import type {
  IntegrationConnectionState,
  IntegrationSlotId,
  IntegrationStatusRecord,
} from '../../src/contracts/ecosystem.ts';
import {
  getSavedIntegrationChecks,
  listTtsAssetsCount,
  logSystemEvent,
  saveIntegrationCheck,
} from '../db/media-db.ts';
import { checkMediaProcessor } from './media-processor.ts';
import { assertWithinAiBudget } from './budget-guard.ts';
import {
  computeLocalStorageStats,
  GcsStorageAdapter,
  getActiveStorageAdapter,
  LocalDiskStorageAdapter,
  R2StorageAdapter,
  SupabaseStorageAdapter,
} from './storage-adapter.ts';
import { getActiveTtsProviderInfo } from './tts-service.ts';

function envPresence(names: string[]): string[] {
  return names.filter((n) => {
    const val = process.env[n];
    return Boolean(val && val.trim() && !val.startsWith('MY_'));
  });
}

function getSlotMeta(id: IntegrationSlotId): {
  label: string;
  provider: string;
  requiredEnvVars: string[];
  fallbackNote: string;
} {
  switch (id) {
    case 'ai_provider':
      return {
        label: 'AI Provider (Lessons / Tutor / Writing)',
        provider: 'Gemini API (gemini-helium)',
        requiredEnvVars: ['GEMINI_API_KEY'],
        fallbackNote: 'No mock fallback; returns HTTP 503 if key is missing.',
      };
    case 'tts_provider': {
      const tts = getActiveTtsProviderInfo();
      return {
        label: 'Text-to-Speech (Neural Audio)',
        provider:
          tts.provider === 'google_cloud_tts'
            ? 'Google Cloud TTS'
            : tts.provider === 'elevenlabs'
            ? 'ElevenLabs'
            : tts.provider === 'gemini_tts'
            ? 'Gemini 3.8 TTS (v1beta)'
            : 'Not configured (Browser fallback)',
        requiredEnvVars: ['GEMINI_API_KEY', 'GOOGLE_CLOUD_TTS_API_KEY', 'ELEVENLABS_API_KEY'],
        fallbackNote: 'Browser Web Speech API fallback remains active when offline.',
      };
    }
    case 'video_generator':
      return {
        label: 'AI Video Generator',
        provider: process.env.VEO_API_KEY
          ? 'Veo API'
          : 'Gemini Omni Flash (gemini-omni-1.2-flash — paid key required)',
        requiredEnvVars: ['VEO_API_KEY', 'GEMINI_API_KEY'],
        fallbackNote: 'Upload real MP4/WebM + .vtt/.srt subtitles manually in Admin Dashboard.',
      };
    case 'video_hosting':
      return {
        label: 'Video Hosting / Streaming CDN',
        provider: process.env.CLOUDFLARE_STREAM_TOKEN
          ? 'Cloudflare Stream'
          : process.env.BUNNY_STREAM_API_KEY
          ? 'Bunny Stream'
          : 'Local Range Streaming (/api/media/:id/stream)',
        requiredEnvVars: ['CLOUDFLARE_STREAM_ACCOUNT_ID', 'CLOUDFLARE_STREAM_TOKEN', 'BUNNY_STREAM_LIBRARY_ID', 'BUNNY_STREAM_API_KEY'],
        fallbackNote: 'Direct HTTP Range streaming from persistent media storage works out of the box.',
      };
    case 'cloud_storage': {
      const active = getActiveStorageAdapter();
      return {
        label: 'Cloud Media Storage',
        provider:
          active.id === 'r2'
            ? 'Cloudflare R2'
            : active.id === 'gcs'
            ? 'Google Cloud Storage'
            : active.id === 'supabase'
            ? 'Supabase Storage'
            : 'Local Persistent Disk (data/media/)',
        requiredEnvVars: ['R2_ENDPOINT', 'R2_BUCKET', 'GCS_BUCKET', 'SUPABASE_URL', 'SUPABASE_MEDIA_BUCKET'],
        fallbackNote: 'Files are saved cleanly on disk outside SQLite with SHA-256 verification.',
      };
    }
    case 'audio_storage': {
      const active = getActiveStorageAdapter();
      return {
        label: 'Audio Cache & Storage',
        provider: `${active.id} (TTS WAV/MP3 cache)`,
        requiredEnvVars: ['R2_BUCKET', 'GCS_BUCKET', 'SUPABASE_MEDIA_BUCKET'],
        fallbackNote: 'Deduplicated by SHA-256 hash of text + accent + voice + speed.',
      };
    }
    case 'media_processor':
      return {
        label: 'Media Processing (FFmpeg)',
        provider: 'ffmpeg / ffprobe (local binary)',
        requiredEnvVars: [],
        fallbackNote: 'Extracts duration, codec info, and JPEG poster frames on upload.',
      };
  }
}

const ALL_SLOTS: IntegrationSlotId[] = [
  'ai_provider',
  'tts_provider',
  'video_generator',
  'video_hosting',
  'cloud_storage',
  'audio_storage',
  'media_processor',
];

export function listIntegrationStatuses(): IntegrationStatusRecord[] {
  const saved = getSavedIntegrationChecks();
  return ALL_SLOTS.map((id) => {
    const meta = getSlotMeta(id);
    const row = saved.get(id);
    const present = envPresence(meta.requiredEnvVars);
    // Strict honesty: NEVER report 'connected' unless a real live probe saved it!
    const status: IntegrationConnectionState = row
      ? (row.status as IntegrationConnectionState)
      : 'not_configured';
    return {
      id,
      label: meta.label,
      provider: row?.provider ? String(row.provider) : meta.provider,
      status,
      requiredEnvVars: meta.requiredEnvVars,
      presentEnvVars: present,
      fallbackNote: meta.fallbackNote,
      lastCheckedAt: row?.last_checked_at ? String(row.last_checked_at) : null,
      latencyMs: typeof row?.latency_ms === 'number' ? row.latency_ms : null,
      lastError: row?.last_error ? String(row.last_error) : null,
      usageHint: row?.usage_hint ? String(row.usage_hint) : null,
      details: row?.details_json ? JSON.parse(String(row.details_json)) : {},
    };
  });
}

export async function testIntegrationSlot(id: IntegrationSlotId): Promise<IntegrationStatusRecord> {
  const meta = getSlotMeta(id);
  const start = Date.now();
  let status: IntegrationConnectionState = 'not_configured';
  let lastError: string | null = null;
  let usageHint: string | null = null;
  let details: Record<string, string | number | boolean | null> = {};

  try {
    if (id === 'ai_provider') {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        status = 'not_configured';
        lastError = 'GEMINI_API_KEY is not set.';
      } else {
        assertWithinAiBudget('integration_probe_ai');
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { timeout: 15_000, headers: { 'User-Agent': 'aistudio-build' } },
        });
        const r = await ai.interactions.create({
          model: 'gemini-helium',
          input: 'Reply with exact word: OK',
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        if (r.output_text?.trim()) {
          status = 'connected';
          usageHint = 'Live text & structured JSON generation verified.';
          details = { model: 'gemini-helium', replyLength: r.output_text.trim().length };
        } else {
          status = 'error';
          lastError = 'Gemini responded with empty output_text.';
        }
      }
    } else if (id === 'tts_provider') {
      const tts = getActiveTtsProviderInfo();
      if (!tts.configured) {
        status = 'not_configured';
        lastError = 'No server TTS key configured (browser SpeechSynthesis fallback only).';
      } else if (tts.provider === 'gemini_tts') {
        assertWithinAiBudget('integration_probe_tts');
        const audioAi = new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          apiVersion: 'v1beta',
          httpOptions: { timeout: 25_000, headers: { 'User-Agent': 'aistudio-build' } },
        });
        const r = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [{ type: 'text', text: 'OK' }],
          response_format: { type: 'audio' },
          generation_config: { speech_config: [{ language: 'en-GB', voice: 'Kore' }] },
          store: false,
        });
        const bytes = r.output_audio?.data ? Buffer.from(r.output_audio.data, 'base64').length : 0;
        if (bytes > 100) {
          status = 'connected';
          usageHint = `${listTtsAssetsCount()} cached server TTS audio file(s).`;
          details = { model: 'gemini-3.8-flash-lite-tts', probeBytes: bytes, mimeType: r.output_audio?.mime_type || 'audio/wav' };
        } else {
          status = 'error';
          lastError = 'TTS probe returned empty audio payload.';
        }
      } else {
        // Google Cloud TTS or ElevenLabs key present
        status = 'not_configured';
        usageHint = `Provider ${tts.provider} key detected; trigger a real synthesis request to confirm quota.`;
      }
    } else if (id === 'video_generator') {
      if (process.env.VEO_API_KEY) {
        status = 'not_configured';
        lastError = 'VEO_API_KEY is present, but no non-billable ping endpoint is enabled. Use Admin Video Generation trigger explicitly.';
      } else {
        status = 'not_configured';
        lastError = 'Automatic AI video generation (Veo / gemini-omni-1.2-flash) requires a paid video API key. Manual MP4/WebM upload is active.';
      }
    } else if (id === 'video_hosting') {
      if (process.env.CLOUDFLARE_STREAM_TOKEN && process.env.CLOUDFLARE_STREAM_ACCOUNT_ID) {
        const res = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(process.env.CLOUDFLARE_STREAM_ACCOUNT_ID)}/stream?limit=1`,
          { headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_STREAM_TOKEN}` } }
        );
        status = res.ok ? 'connected' : 'error';
        lastError = res.ok ? null : `Cloudflare Stream HTTP ${res.status}`;
      } else if (process.env.BUNNY_STREAM_API_KEY && process.env.BUNNY_STREAM_LIBRARY_ID) {
        const res = await fetch(
          `https://video.bunnycdn.com/library/${encodeURIComponent(process.env.BUNNY_STREAM_LIBRARY_ID)}/videos?page=1&itemsPerPage=1`,
          { headers: { AccessKey: process.env.BUNNY_STREAM_API_KEY } }
        );
        status = res.ok ? 'connected' : 'error';
        lastError = res.ok ? null : `Bunny Stream HTTP ${res.status}`;
      } else {
        status = 'not_configured';
        lastError = 'External CDN not configured. Local HTTP 206 Range streaming (/api/media/:id/stream) works for uploaded videos.';
      }
    } else if (id === 'cloud_storage' || id === 'audio_storage') {
      const active = getActiveStorageAdapter();
      const health = await active.healthCheck();
      const diskStats = computeLocalStorageStats();
      status = health.ok ? 'connected' : health.configured ? 'error' : 'not_configured';
      lastError = health.ok ? null : health.detail;
      usageHint =
        id === 'audio_storage'
          ? `${listTtsAssetsCount()} cached TTS assets · ${Math.round((diskStats.byFolder.tts?.bytes ?? 0) / 1024)} KB`
          : `${diskStats.totalFiles} local files · ${Math.round(diskStats.totalBytes / 1024)} KB`;
      details = {
        activeAdapter: active.id,
        r2Configured: new R2StorageAdapter().isConfigured(),
        gcsConfigured: new GcsStorageAdapter().isConfigured(),
        supabaseConfigured: new SupabaseStorageAdapter().isConfigured(),
        localWritable: active instanceof LocalDiskStorageAdapter ? health.ok : null,
      };
    } else if (id === 'media_processor') {
      const mp = await checkMediaProcessor(true);
      status = mp.ffmpegAvailable && mp.ffprobeAvailable ? 'connected' : 'error';
      lastError = mp.error;
      usageHint = mp.ffmpegVersion;
      details = { ffmpegAvailable: mp.ffmpegAvailable, ffprobeAvailable: mp.ffprobeAvailable };
    }
  } catch (err) {
    status = 'error';
    lastError = err instanceof Error ? err.message : 'Integration check failed.';
    logSystemEvent('error', 'integration_manager', `Check failed for ${id}: ${lastError}`);
  }

  const latencyMs = Date.now() - start;
  saveIntegrationCheck({
    id,
    provider: meta.provider,
    status,
    latencyMs,
    lastError,
    usageHint,
    details,
  });

  return listIntegrationStatuses().find((s) => s.id === id)!;
}

export async function testAllIntegrations(): Promise<IntegrationStatusRecord[]> {
  const results: IntegrationStatusRecord[] = [];
  for (const slot of ALL_SLOTS) {
    results.push(await testIntegrationSlot(slot));
  }
  return results;
}
