import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import type { MediaAssetRecord, TtsVoiceSpec } from '../../src/contracts/ecosystem.ts';
import {
  getCachedTtsAsset,
  insertMediaAsset,
  logApiUsage,
  logSystemEvent,
  saveTtsCacheRecord,
} from '../db/media-db.ts';
import { getActiveStorageAdapter } from './storage-adapter.ts';
import { assertWithinAiBudget } from './budget-guard.ts';
import { runWithJobLock, withRetry } from './reliability.ts';

export class TtsNotConfiguredError extends Error {
  readonly fallback = 'browser_speech' as const;
  constructor(message: string) {
    super(message);
    this.name = 'TtsNotConfiguredError';
  }
}

export const TTS_VOICES: TtsVoiceSpec[] = [
  {
    id: 'Kore',
    label: 'Kore (Warm Female)',
    accent: 'en-GB',
    gender: 'female',
    provider: 'gemini_tts',
    model: 'gemini-3.8-flash-lite-tts',
    styleHint: 'Clear, natural British RP tutor',
  },
  {
    id: 'Charon',
    label: 'Charon (Calm Male)',
    accent: 'en-GB',
    gender: 'male',
    provider: 'gemini_tts',
    model: 'gemini-3.8-flash-lite-tts',
    styleHint: 'Composed British presenter',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr (Bright Female)',
    accent: 'en-US',
    gender: 'female',
    provider: 'gemini_tts',
    model: 'gemini-3.8-flash-lite-tts',
    styleHint: 'Friendly General American speaker',
  },
  {
    id: 'Puck',
    label: 'Puck (Clear Male)',
    accent: 'en-US',
    gender: 'male',
    provider: 'gemini_tts',
    model: 'gemini-3.8-flash-lite-tts',
    styleHint: 'Energetic General American host',
  },
  {
    id: 'Fenrir',
    label: 'Fenrir (Deep Male)',
    accent: 'en-US',
    gender: 'male',
    provider: 'gemini_tts',
    model: 'gemini-3.8-flash-lite-tts',
    styleHint: 'Deep documentary narrator',
  },
];

// Dedicated v1beta client for Gemini 3.8 TTS (do NOT modify shared v1 client)
let cachedAudioAi: GoogleGenAI | null = null;
function getGeminiAudioClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        timeout: 35_000,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return cachedAudioAi;
}

export function getActiveTtsProviderInfo(): {
  provider: 'gemini_tts' | 'google_cloud_tts' | 'elevenlabs' | 'browser_fallback';
  configured: boolean;
  availableVoices: TtsVoiceSpec[];
} {
  if (process.env.GOOGLE_CLOUD_TTS_API_KEY) {
    return {
      provider: 'google_cloud_tts',
      configured: true,
      availableVoices: TTS_VOICES,
    };
  }
  if (process.env.ELEVENLABS_API_KEY) {
    return {
      provider: 'elevenlabs',
      configured: true,
      availableVoices: TTS_VOICES,
    };
  }
  if (getGeminiAudioClient()) {
    return {
      provider: 'gemini_tts',
      configured: true,
      availableVoices: TTS_VOICES,
    };
  }
  return {
    provider: 'browser_fallback',
    configured: false,
    availableVoices: [
      {
        id: 'browser_default',
        label: 'Browser SpeechSynthesis',
        accent: 'en-GB',
        gender: 'neutral',
        provider: 'browser_fallback',
        model: 'Web Speech API',
        styleHint: 'Device local voice fallback',
      },
    ],
  };
}

export function buildTtsCacheKey(input: {
  text: string;
  accent: 'en-GB' | 'en-US';
  voiceId: string;
  speed: number;
  format?: string;
  provider?: string;
}): string {
  const normalized = [
    input.provider ?? 'auto',
    input.accent,
    input.voiceId,
    input.speed.toFixed(2),
    input.format ?? 'audio/wav',
    input.text.trim(),
  ].join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function estimateTtsCostUsd(provider: string, chars: number): number {
  if (provider === 'google_cloud_tts') return (chars / 1_000_000) * 16;
  if (provider === 'elevenlabs') return (chars / 1_000) * 0.18;
  // Approximate low unit tracking for Gemini TTS
  return (chars / 1_000_000) * 4;
}

async function synthesizeWithGeminiTts(input: {
  text: string;
  accent: 'en-GB' | 'en-US';
  voiceId: string;
  styleHint?: string;
}): Promise<{ buffer: Buffer; mimeType: string; model: string }> {
  const audioAi = getGeminiAudioClient();
  if (!audioAi) {
    throw new TtsNotConfiguredError('Gemini TTS requires GEMINI_API_KEY.');
  }
  const model = 'gemini-3.8-flash-lite-tts';
  const voice = TTS_VOICES.some((v) => v.id === input.voiceId)
    ? input.voiceId
    : input.accent === 'en-US'
    ? 'Zephyr'
    : 'Kore';
  const style =
    input.styleHint ||
    (input.accent === 'en-US'
      ? 'Clear, natural General American English pronunciation for learners'
      : 'Clear, natural British RP English pronunciation for learners');

  const interaction = await withRetry(
    () =>
      audioAi.interactions.create({
        model,
        input: [
          {
            type: 'text',
            text: input.text,
            annotations: [{ type: 'speech_metadata', style }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: input.accent, voice }],
        },
        store: false,
      }),
    { retries: 1, timeoutMs: 35_000 }
  );

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error(`Gemini TTS returned no audio output (status: ${interaction.status ?? 'unknown'})`);
  }
  return {
    buffer: Buffer.from(audio.data, 'base64'),
    mimeType: audio.mime_type || 'audio/wav',
    model,
  };
}

async function synthesizeWithGoogleCloudTts(input: {
  text: string;
  accent: 'en-GB' | 'en-US';
  voiceId: string;
  speed: number;
}): Promise<{ buffer: Buffer; mimeType: string; model: string }> {
  const key = process.env.GOOGLE_CLOUD_TTS_API_KEY;
  if (!key) throw new TtsNotConfiguredError('GOOGLE_CLOUD_TTS_API_KEY is not configured.');
  const voiceName =
    input.voiceId.startsWith('en-')
      ? input.voiceId
      : input.accent === 'en-US'
      ? 'en-US-Neural2-F'
      : 'en-GB-Neural2-A';
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text: input.text },
      voice: { languageCode: input.accent, name: voiceName },
      audioConfig: { audioEncoding: 'MP3', speakingRate: Math.max(0.6, Math.min(1.4, input.speed)) },
    }),
  });
  if (!res.ok) throw new Error(`Google Cloud TTS failed (HTTP ${res.status})`);
  const data = (await res.json()) as { audioContent?: string };
  if (!data.audioContent) throw new Error('Google Cloud TTS returned empty audioContent.');
  return {
    buffer: Buffer.from(data.audioContent, 'base64'),
    mimeType: 'audio/mpeg',
    model: voiceName,
  };
}

export async function synthesizeSpeechCached(input: {
  text: string;
  accent?: 'en-GB' | 'en-US';
  voiceId?: string;
  speed?: number;
  linkedEntityType?: string | null;
  linkedEntityId?: string | null;
  title?: string;
}): Promise<{
  cached: boolean;
  provider: string;
  model: string;
  voiceId: string;
  accent: 'en-GB' | 'en-US';
  mediaAsset: MediaAssetRecord;
}> {
  const text = input.text.trim().slice(0, 1800);
  if (!text) throw new Error('Text is required for speech synthesis.');
  const accent: 'en-GB' | 'en-US' = input.accent === 'en-US' ? 'en-US' : 'en-GB';
  const speed = Math.max(0.65, Math.min(1.4, Number(input.speed ?? 1)));
  const active = getActiveTtsProviderInfo();
  if (!active.configured) {
    throw new TtsNotConfiguredError('No server-side TTS provider is configured.');
  }
  const voiceId =
    input.voiceId && TTS_VOICES.some((v) => v.id === input.voiceId)
      ? input.voiceId
      : accent === 'en-US'
      ? 'Zephyr'
      : 'Kore';

  const format = active.provider === 'google_cloud_tts' ? 'audio/mpeg' : 'audio/wav';
  const cacheKey = buildTtsCacheKey({
    text,
    accent,
    voiceId,
    speed,
    format,
    provider: active.provider,
  });

  const existing = getCachedTtsAsset(cacheKey);
  if (existing) {
    logApiUsage({
      service: 'tts',
      provider: existing.provider,
      operation: 'synthesize',
      model: existing.model,
      units: text.length,
      estimatedCostUsd: 0,
      status: 'cache_hit',
      latencyMs: 1,
    });
    return {
      cached: true,
      provider: existing.provider,
      model: existing.model,
      voiceId: existing.voiceId,
      accent,
      mediaAsset: existing.mediaAsset,
    };
  }

  return runWithJobLock(`tts:${cacheKey}`, async () => {
    const start = Date.now();
    try {
      assertWithinAiBudget('tts_synthesize');
      const result =
        active.provider === 'google_cloud_tts'
          ? await synthesizeWithGoogleCloudTts({ text, accent, voiceId, speed })
          : await synthesizeWithGeminiTts({ text, accent, voiceId });

      const ext = result.mimeType.includes('mpeg') ? '.mp3' : '.wav';
      const storage = getActiveStorageAdapter();
      const storageKey = `tts/${cacheKey.slice(0, 2)}/${cacheKey}${ext}`;
      const stored = await storage.putObject(storageKey, result.buffer, result.mimeType);

      const asset = insertMediaAsset({
        title: input.title || `TTS: ${text.slice(0, 48)}`,
        assetType: 'audio',
        mimeType: result.mimeType,
        sizeBytes: stored.sizeBytes,
        storageProvider: stored.provider,
        storageKey: stored.storageKey,
        publicUrl: stored.publicUrl,
        linkedEntityType: input.linkedEntityType ?? 'tts',
        linkedEntityId: input.linkedEntityId ?? null,
        status: 'ready',
        sha256: stored.sha256,
        durationSec: null,
      });

      saveTtsCacheRecord({
        cacheKey,
        mediaAssetId: asset.id,
        provider: active.provider,
        model: result.model,
        voiceId,
        accent,
        speed,
        textPreview: text,
        charCount: text.length,
      });

      logApiUsage({
        service: 'tts',
        provider: active.provider,
        operation: 'synthesize',
        model: result.model,
        units: text.length,
        estimatedCostUsd: estimateTtsCostUsd(active.provider, text.length),
        status: 'ok',
        latencyMs: Date.now() - start,
      });

      return {
        cached: false,
        provider: active.provider,
        model: result.model,
        voiceId,
        accent,
        mediaAsset: asset,
      };
    } catch (err) {
      logApiUsage({
        service: 'tts',
        provider: active.provider,
        operation: 'synthesize',
        units: text.length,
        estimatedCostUsd: 0,
        status: 'error',
        latencyMs: Date.now() - start,
      });
      logSystemEvent('error', 'tts_service', err instanceof Error ? err.message : 'TTS failed', {
        provider: active.provider,
        accent,
        voiceId,
      });
      throw err;
    }
  });
}

export async function synthesizeDialogueCached(input: {
  lines: Array<{ speaker: string; text: string }>;
  accent?: 'en-GB' | 'en-US';
  linkedEntityType?: string | null;
  linkedEntityId?: string | null;
  title?: string;
}): Promise<{
  cached: boolean;
  provider: string;
  model: string;
  mediaAsset: MediaAssetRecord;
}> {
  const audioAi = getGeminiAudioClient();
  if (!audioAi) {
    throw new TtsNotConfiguredError('Multi-speaker dialogue TTS requires GEMINI_API_KEY.');
  }
  const cleanLines = input.lines
    .map((l) => ({ speaker: l.speaker.trim().slice(0, 32) || 'Speaker', text: l.text.trim().slice(0, 400) }))
    .filter((l) => l.text.length > 0)
    .slice(0, 12);
  if (cleanLines.length === 0) throw new Error('At least one dialogue line is required.');

  const accent: 'en-GB' | 'en-US' = input.accent === 'en-US' ? 'en-US' : 'en-GB';
  const joined = cleanLines.map((l) => `${l.speaker}: ${l.text}`).join('\n');
  const cacheKey = buildTtsCacheKey({
    text: joined,
    accent,
    voiceId: 'dialogue_multi',
    speed: 1,
    format: 'audio/wav',
    provider: 'gemini_tts_dialogue',
  });
  const existing = getCachedTtsAsset(cacheKey);
  if (existing) {
    return {
      cached: true,
      provider: existing.provider,
      model: existing.model,
      mediaAsset: existing.mediaAsset,
    };
  }

  return runWithJobLock(`tts-dlg:${cacheKey}`, async () => {
    assertWithinAiBudget('tts_dialogue');
    const start = Date.now();
    const uniqueSpeakers = Array.from(new Set(cleanLines.map((l) => l.speaker)));
    const voicePool = accent === 'en-US' ? ['Zephyr', 'Puck', 'Fenrir', 'Kore'] : ['Kore', 'Charon', 'Zephyr', 'Puck'];
    const speakerConfigs = uniqueSpeakers.map((speaker, idx) => ({
      speaker,
      voice: voicePool[idx % voicePool.length],
    }));

    const model = 'gemini-3.8-flash-tts';
    const interaction = await withRetry(
      () =>
        audioAi.interactions.create({
          model,
          input: cleanLines.map((line) => ({
            type: 'text',
            text: `${line.speaker}: ${line.text}`,
            annotations: [
              {
                type: 'speech_metadata',
                speaker: line.speaker,
                style:
                  accent === 'en-US'
                    ? 'Natural conversational American English'
                    : 'Natural conversational British English',
              },
            ],
          })),
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: { speakers: speakerConfigs },
          },
          store: false,
        }),
      { retries: 1, timeoutMs: 45_000 }
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error('Multi-speaker TTS returned no audio.');
    }
    const buffer = Buffer.from(audio.data, 'base64');
    const storage = getActiveStorageAdapter();
    const stored = await storage.putObject(`tts/${cacheKey.slice(0, 2)}/${cacheKey}.wav`, buffer, 'audio/wav');
    const asset = insertMediaAsset({
      title: input.title || `Dialogue TTS (${uniqueSpeakers.length} speakers)`,
      assetType: 'audio',
      mimeType: 'audio/wav',
      sizeBytes: stored.sizeBytes,
      storageProvider: stored.provider,
      storageKey: stored.storageKey,
      publicUrl: stored.publicUrl,
      linkedEntityType: input.linkedEntityType ?? 'listening',
      linkedEntityId: input.linkedEntityId ?? null,
      status: 'ready',
      sha256: stored.sha256,
      durationSec: null,
    });
    saveTtsCacheRecord({
      cacheKey,
      mediaAssetId: asset.id,
      provider: 'gemini_tts_dialogue',
      model,
      voiceId: speakerConfigs.map((s) => `${s.speaker}:${s.voice}`).join(','),
      accent,
      speed: 1,
      textPreview: joined,
      charCount: joined.length,
    });
    logApiUsage({
      service: 'tts',
      provider: 'gemini_tts_dialogue',
      operation: 'synthesize_dialogue',
      model,
      units: joined.length,
      estimatedCostUsd: estimateTtsCostUsd('gemini_tts', joined.length),
      status: 'ok',
      latencyMs: Date.now() - start,
    });
    return {
      cached: false,
      provider: 'gemini_tts_dialogue',
      model,
      mediaAsset: asset,
    };
  });
}
