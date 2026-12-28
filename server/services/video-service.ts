import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { CurriculumLevel } from '../../src/contracts/models.ts';
import type {
  MediaAssetRecord,
  VideoLessonSpec,
  VideoLessonType,
  VideoPipelineStatus,
} from '../../src/contracts/ecosystem.ts';
import { getVideoSpecsFromDb } from '../db/ecosystem-db.ts';
import {
  createGenerationJob,
  ensureMediaSchema,
  getMediaAssetById,
  insertMediaAsset,
  logSystemEvent,
  updateGenerationJob,
  updateVideoMediaLink,
} from '../db/media-db.ts';
import { extractVideoPoster, probeMediaFile } from './media-processor.ts';
import { getActiveStorageAdapter } from './storage-adapter.ts';
import { extractYouTubeVideoId } from './free-video-builder.ts';
import {
  ALLOWED_SUBTITLE_MIMES,
  ALLOWED_VIDEO_MIMES,
  extensionForMime,
  MAX_SUBTITLE_BYTES,
  MAX_VIDEO_BYTES,
  normalizeMediaMime,
  sanitizeFilename,
  srtToVtt,
} from '../utils/subtitles.ts';

export function listEnrichedVideos(opts?: {
  level?: CurriculumLevel;
  type?: VideoLessonType;
}): VideoLessonSpec[] {
  const db = ensureMediaSchema();
  const base = getVideoSpecsFromDb(opts);
  const extraRows = db
    .prepare('SELECT id, status, media_asset_id, subtitle_asset_id, poster_url, stream_url, duration_sec FROM video_specs')
    .all() as Array<{
      id: string;
      status: string;
      media_asset_id: string | null;
      subtitle_asset_id: string | null;
      poster_url: string | null;
      stream_url: string | null;
      duration_sec: number;
    }>;
  const extraById = new Map(extraRows.map((r) => [r.id, r]));

  return base.map((v) => {
    const ext = extraById.get(v.id);
    if (!ext) return { ...v, status: 'scenario_ready', mediaAssetId: null, subtitleAssetId: null, subtitleUrl: null, posterUrl: null };
    const mediaAsset = ext.media_asset_id ? getMediaAssetById(ext.media_asset_id) : null;
    const subAsset = ext.subtitle_asset_id ? getMediaAssetById(ext.subtitle_asset_id) : null;

    // Honesty invariant: status is 'ready' ONLY when a real playable media asset or explicit streamUrl exists!
    let honestStatus = ext.status as VideoPipelineStatus;
    let streamUrl = ext.stream_url;
    if (mediaAsset && mediaAsset.status === 'ready') {
      honestStatus = 'ready';
      streamUrl = mediaAsset.publicUrl || `/api/media/${mediaAsset.id}/stream`;
    } else if (honestStatus === 'linked_stream' && streamUrl && streamUrl.startsWith('https://')) {
      honestStatus = 'linked_stream';
    } else if (honestStatus === 'ready' || honestStatus === 'linked_stream') {
      if (!streamUrl) honestStatus = 'scenario_ready';
    } else if (honestStatus === 'pipeline_ready') {
      honestStatus = 'scenario_ready';
    }

    return {
      ...v,
      status: honestStatus,
      durationSec: ext.duration_sec || v.durationSec,
      streamUrl: streamUrl || null,
      mediaAssetId: mediaAsset?.id ?? null,
      subtitleAssetId: subAsset?.id ?? null,
      subtitleUrl: subAsset ? `/api/media/${subAsset.id}/stream` : null,
      posterUrl: ext.poster_url ?? null,
    };
  });
}

export async function attachUploadedVideoFile(input: {
  videoId: string;
  fileBuffer: Buffer;
  originalName: string;
  mimeType: string;
}): Promise<{
  video: VideoLessonSpec;
  mediaAsset: MediaAssetRecord;
  probe: { durationSec: number | null; videoCodec: string | null; audioCodec: string | null };
}> {
  const cleanMime = normalizeMediaMime(input.mimeType);
  if (!ALLOWED_VIDEO_MIMES.has(cleanMime)) {
    throw new Error(`Unsupported video MIME type "${cleanMime}". Allowed: MP4, WebM, MOV.`);
  }
  if (input.fileBuffer.length === 0) {
    throw new Error('Uploaded video file is empty.');
  }
  if (input.fileBuffer.length > MAX_VIDEO_BYTES) {
    throw new Error(`Video exceeds ${Math.round(MAX_VIDEO_BYTES / (1024 * 1024))} MB limit.`);
  }

  const all = listEnrichedVideos();
  const target = all.find((v) => v.id === input.videoId);
  if (!target) throw new Error(`Video lesson "${input.videoId}" not found.`);

  const jobId = createGenerationJob({
    jobType: 'video_upload',
    entityId: input.videoId,
    provider: getActiveStorageAdapter().id,
    status: 'running',
    meta: { originalName: sanitizeFilename(input.originalName), bytes: input.fileBuffer.length },
  });

  try {
    updateVideoMediaLink({ videoId: input.videoId, status: 'uploading' });

    const ext = extensionForMime(cleanMime);
    const safeName = sanitizeFilename(input.originalName.replace(/\.[^.]+$/, ''));
    const storageKey = `videos/${input.videoId}/${Date.now()}_${safeName}${ext}`;
    const storage = getActiveStorageAdapter();
    const stored = await storage.putObject(storageKey, input.fileBuffer, cleanMime);

    updateVideoMediaLink({ videoId: input.videoId, status: 'processing' });

    // Probe real video metadata & extract poster via ffprobe/ffmpeg if local file exists
    let durationSec: number | null = null;
    let videoCodec: string | null = null;
    let audioCodec: string | null = null;
    let posterUrl: string | null = null;

    const localPath = storage.getLocalPath(stored.storageKey);
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-vid-'));
    try {
      const probePath = localPath ?? path.join(tempDir, `probe${ext}`);
      if (!localPath) fs.writeFileSync(probePath, input.fileBuffer);
      const probed = await probeMediaFile(probePath);
      durationSec = probed.durationSec;
      videoCodec = probed.videoCodec;
      audioCodec = probed.audioCodec;

      const posterTmp = path.join(tempDir, 'poster.jpg');
      const posterOk = await extractVideoPoster(probePath, posterTmp, Math.min(1, (durationSec ?? 1) / 3));
      if (posterOk && fs.existsSync(posterTmp)) {
        const posterBuf = fs.readFileSync(posterTmp);
        const posterStored = await storage.putObject(
          `posters/${input.videoId}_${Date.now()}.jpg`,
          posterBuf,
          'image/jpeg'
        );
        const posterAsset = insertMediaAsset({
          title: `Poster: ${target.title.en}`,
          assetType: 'poster',
          mimeType: 'image/jpeg',
          sizeBytes: posterStored.sizeBytes,
          storageProvider: posterStored.provider,
          storageKey: posterStored.storageKey,
          publicUrl: posterStored.publicUrl,
          linkedEntityType: 'video',
          linkedEntityId: input.videoId,
          status: 'ready',
          sha256: posterStored.sha256,
        });
        posterUrl = posterAsset.publicUrl || `/api/media/${posterAsset.id}/stream`;
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }

    const mediaAsset = insertMediaAsset({
      title: `${target.title.en} (${safeName}${ext})`,
      assetType: 'video',
      mimeType: cleanMime,
      sizeBytes: stored.sizeBytes,
      storageProvider: stored.provider,
      storageKey: stored.storageKey,
      publicUrl: stored.publicUrl,
      linkedEntityType: 'video',
      linkedEntityId: input.videoId,
      status: 'ready',
      sha256: stored.sha256,
      durationSec,
    });

    const streamUrl = mediaAsset.publicUrl || `/api/media/${mediaAsset.id}/stream`;
    updateVideoMediaLink({
      videoId: input.videoId,
      status: 'ready',
      mediaAssetId: mediaAsset.id,
      posterUrl,
      streamUrl,
      durationSec,
    });
    updateGenerationJob(jobId, 'completed', null, { mediaAssetId: mediaAsset.id, durationSec });

    const updated = listEnrichedVideos().find((v) => v.id === input.videoId)!;
    return { video: updated, mediaAsset, probe: { durationSec, videoCodec, audioCodec } };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Video upload failed.';
    updateVideoMediaLink({ videoId: input.videoId, status: 'failed' });
    updateGenerationJob(jobId, 'failed', msg);
    logSystemEvent('error', 'video_service', `Upload failed for ${input.videoId}: ${msg}`);
    throw err;
  }
}

export async function attachUploadedSubtitleFile(input: {
  videoId: string;
  content: string;
  originalName: string;
  mimeType?: string;
}): Promise<{ video: VideoLessonSpec; subtitleAsset: MediaAssetRecord }> {
  const cleanMime = normalizeMediaMime(input.mimeType || 'text/vtt');
  if (!ALLOWED_SUBTITLE_MIMES.has(input.mimeType?.toLowerCase() || 'text/vtt') && cleanMime !== 'text/vtt') {
    throw new Error('Unsupported subtitle format. Upload .vtt or .srt files.');
  }
  const vttContent = srtToVtt(input.content);
  const buffer = Buffer.from(vttContent, 'utf-8');
  if (buffer.length > MAX_SUBTITLE_BYTES) {
    throw new Error('Subtitle file exceeds 2 MB limit.');
  }

  const all = listEnrichedVideos();
  const target = all.find((v) => v.id === input.videoId);
  if (!target) throw new Error(`Video lesson "${input.videoId}" not found.`);

  const storage = getActiveStorageAdapter();
  const safeBase = sanitizeFilename(input.originalName.replace(/\.[^.]+$/, ''));
  const stored = await storage.putObject(
    `subtitles/${input.videoId}/${Date.now()}_${safeBase}.vtt`,
    buffer,
    'text/vtt'
  );

  const subtitleAsset = insertMediaAsset({
    title: `Subtitles: ${target.title.en} (${safeBase}.vtt)`,
    assetType: 'subtitle',
    mimeType: 'text/vtt; charset=utf-8',
    sizeBytes: stored.sizeBytes,
    storageProvider: stored.provider,
    storageKey: stored.storageKey,
    publicUrl: stored.publicUrl,
    linkedEntityType: 'video',
    linkedEntityId: input.videoId,
    status: 'ready',
    sha256: stored.sha256,
  });

  updateVideoMediaLink({
    videoId: input.videoId,
    status: target.status,
    subtitleAssetId: subtitleAsset.id,
  });

  const updated = listEnrichedVideos().find((v) => v.id === input.videoId)!;
  return { video: updated, subtitleAsset };
}

export async function queueAiVideoGeneration(videoId: string): Promise<{
  ok: false;
  status: 'not_configured';
  message: string;
  requiredEnvVars: string[];
}> {
  const all = listEnrichedVideos();
  const target = all.find((v) => v.id === videoId);
  if (!target) throw new Error(`Video lesson "${videoId}" not found.`);

  const jobId = createGenerationJob({
    jobType: 'video_generate_ai',
    entityId: videoId,
    provider: process.env.VEO_API_KEY ? 'veo_api' : 'gemini-omni-1.2-flash',
    status: 'failed',
    errorMessage:
      'External AI video generation requires a paid video API key (VEO_API_KEY or billing-enabled Gemini key with gemini-omni-1.2-flash). Use manual MP4/WebM upload for immediate playback.',
  });
  logSystemEvent('warn', 'video_service', `AI video generation requested without paid key for ${videoId} (job ${jobId}).`);

  return {
    ok: false,
    status: 'not_configured',
    message:
      'AI video generation requires a paid API key (VEO_API_KEY or paid Gemini Omni Flash key). Upload a real MP4/WebM video + .vtt/.srt subtitles manually instead.',
    requiredEnvVars: ['VEO_API_KEY', 'GEMINI_API_KEY (paid tier for gemini-omni-1.2-flash)'],
  };
}

export function attachYouTubeLink(
  videoId: string,
  rawUrl: string
): { video: VideoLessonSpec; youtubeId: string; embedUrl: string } {
  const youtubeId = extractYouTubeVideoId(rawUrl);
  if (!youtubeId) {
    throw new Error('Please paste a valid YouTube URL (youtube.com/watch?v=... or youtu.be/...).');
  }
  const target = listEnrichedVideos().find((v) => v.id === videoId);
  if (!target) throw new Error(`Video lesson "${videoId}" not found.`);

  const embedUrl = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`;
  updateVideoMediaLink({
    videoId,
    status: 'linked_stream',
    mediaAssetId: null,
    streamUrl: embedUrl,
    posterUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
  });
  logSystemEvent('info', 'video_service', `Linked YouTube video ${youtubeId} to ${videoId}.`);

  const updated = listEnrichedVideos().find((v) => v.id === videoId)!;
  return { video: updated, youtubeId, embedUrl };
}

