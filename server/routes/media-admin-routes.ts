import express, { type Express, type Request, type Response } from 'express';
import fs from 'node:fs';
import {
  getEcosystemDb,
  getEcosystemOverview,
  getListeningMaterialByIdFromDb,
  getListeningMaterialsFromDb,
  getReadingMaterialsFromDb,
} from '../db/ecosystem-db.ts';
import {
  deleteMediaAssetRow,
  ensureMediaSchema,
  getApiUsageSummary,
  getMediaAssetById,
  getSystemLogs,
  getVideoProgress,
  insertMediaAsset,
  linkListeningAudioAsset,
  listGenerationJobs,
  listMediaAssets,
  listTtsAssetsCount,
  logSystemEvent,
  saveLessonQuality,
  saveVideoProgress,
} from '../db/media-db.ts';
import {
  claimFirstRunAdminPassword,
  getAdminAuthStatus,
  loginAdmin,
  logoutAdminToken,
  requireAdmin,
} from '../middleware/admin-auth.ts';
import { evaluateLessonQuality, runQualityAudit } from '../services/content-quality.ts';
import { listIntegrationStatuses, testAllIntegrations, testIntegrationSlot } from '../services/integration-manager.ts';
import { generateAndPersistLesson } from '../services/lesson-author.ts';
import { probeMediaFile } from '../services/media-processor.ts';
import { BudgetLimitExceededError, getBudgetStatus } from '../services/budget-guard.ts';
import { createRateLimiter, runWithJobLock } from '../services/reliability.ts';
import {
  computeLocalStorageStats,
  getActiveStorageAdapter,
  getLocalDiskAdapter,
  resolveSafeStoragePath,
} from '../services/storage-adapter.ts';
import {
  getActiveTtsProviderInfo,
  synthesizeDialogueCached,
  synthesizeSpeechCached,
  TtsNotConfiguredError,
} from '../services/tts-service.ts';
import { buildFreeVideoLesson } from '../services/free-video-builder.ts';
import {
  attachUploadedSubtitleFile,
  attachUploadedVideoFile,
  attachYouTubeLink,
  listEnrichedVideos,
  queueAiVideoGeneration,
} from '../services/video-service.ts';
import {
  ALLOWED_AUDIO_MIMES,
  extensionForMime,
  MAX_AUDIO_BYTES,
  MAX_VIDEO_BYTES,
  normalizeMediaMime,
  sanitizeFilename,
} from '../utils/subtitles.ts';
import type { CurriculumLevel } from '../../src/contracts/models.ts';
import type {
  IntegrationSlotId,
  ListeningFormat,
  ListeningMaterialRecord,
  VideoLessonType,
} from '../../src/contracts/ecosystem.ts';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,96}$/;
const VALID_SLOTS = new Set<IntegrationSlotId>([
  'ai_provider',
  'tts_provider',
  'video_generator',
  'video_hosting',
  'cloud_storage',
  'audio_storage',
  'media_processor',
]);

function enrichListeningItems(items: ListeningMaterialRecord[]): ListeningMaterialRecord[] {
  const db = ensureMediaSchema();
  const rows = db
    .prepare('SELECT id, audio_asset_id, audio_status FROM listening_materials')
    .all() as Array<{ id: string; audio_asset_id: string | null; audio_status: string }>;
  const byId = new Map(rows.map((r) => [r.id, r]));

  return items.map((item) => {
    const ext = byId.get(item.id);
    if (!ext || !ext.audio_asset_id) {
      return { ...item, audioAssetId: null, audioStatus: 'audio_pending' };
    }
    const asset = getMediaAssetById(ext.audio_asset_id);
    if (!asset || asset.status !== 'ready') {
      return { ...item, audioAssetId: null, audioStatus: 'audio_pending' };
    }
    return {
      ...item,
      audioAssetId: asset.id,
      audioStatus: 'audio_ready',
    };
  });
}

function streamLocalFileWithRange(req: Request, res: Response, filePath: string, mimeType: string) {
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Media file missing on disk.' });
    return;
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Cache-Control', 'public, max-age=86400');

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(fileSize - 1, Number(match[2])) : fileSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= fileSize) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', end - start + 1);
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.setHeader('Content-Length', fileSize);
  fs.createReadStream(filePath).pipe(res);
}

export function registerMediaAndAdminRoutes(app: Express): void {
  ensureMediaSchema();

  const ttsLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 25, bucket: 'tts' });
  const adminAuthLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 15, bucket: 'admin_auth' });

  // Override /api/ecosystem/videos & /api/ecosystem/listening with honest enriched status resolvers
  app.get('/api/ecosystem/videos-enriched', (req, res) => {
    try {
      const level = typeof req.query.level === 'string' && req.query.level.trim()
        ? (req.query.level.trim() as CurriculumLevel)
        : undefined;
      const type = typeof req.query.type === 'string' && req.query.type.trim()
        ? (req.query.type.trim() as VideoLessonType)
        : undefined;
      res.json({ items: listEnrichedVideos({ level, type }) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load videos.' });
    }
  });

  app.get('/api/ecosystem/videos/:videoId/progress', (req, res) => {
    const videoId = String(req.params.videoId ?? '').trim();
    if (!SAFE_ID_RE.test(videoId)) {
      res.status(400).json({ error: 'Invalid video ID.' });
      return;
    }
    res.json({ progress: getVideoProgress(videoId) });
  });

  app.post('/api/ecosystem/videos/:videoId/progress', (req, res) => {
    const videoId = String(req.params.videoId ?? '').trim();
    if (!SAFE_ID_RE.test(videoId)) {
      res.status(400).json({ error: 'Invalid video ID.' });
      return;
    }
    const lastPositionSec = Number(req.body?.lastPositionSec ?? 0);
    const completed = Boolean(req.body?.completed);
    const quizScore = typeof req.body?.quizScore === 'number' ? req.body.quizScore : null;
    if (!Number.isFinite(lastPositionSec) || lastPositionSec < 0) {
      res.status(400).json({ error: 'Invalid playback position.' });
      return;
    }
    const progress = saveVideoProgress({ videoId, lastPositionSec, completed, quizScore });
    res.json({ progress });
  });

  app.get('/api/ecosystem/listening-enriched', (req, res) => {
    try {
      const level = typeof req.query.level === 'string' && req.query.level.trim()
        ? (req.query.level.trim() as CurriculumLevel)
        : undefined;
      const format = typeof req.query.format === 'string' && req.query.format.trim()
        ? (req.query.format.trim() as ListeningFormat)
        : undefined;
      const accent =
        req.query.accent === 'en-GB' || req.query.accent === 'en-US' ? req.query.accent : undefined;
      const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : undefined;
      const raw = getListeningMaterialsFromDb({ level, format, accent, query });
      res.json({ items: enrichListeningItems(raw) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load listening items.' });
    }
  });

  // Real HTTP Range streaming for uploaded videos, TTS WAV/MP3, subtitles, and posters
  app.get('/api/media/:assetId/stream', async (req, res) => {
    try {
      const assetId = String(req.params.assetId ?? '').trim();
      if (!SAFE_ID_RE.test(assetId)) {
        res.status(400).json({ error: 'Invalid media asset ID.' });
        return;
      }
      const asset = getMediaAssetById(assetId);
      if (!asset) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }

      if (asset.storageProvider === 'local_disk') {
        const localAdapter = getLocalDiskAdapter();
        const filePath = resolveSafeStoragePath(localAdapter.getBaseDir(), asset.storageKey);
        streamLocalFileWithRange(req, res, filePath, asset.mimeType);
        return;
      }

      const storage = getActiveStorageAdapter();
      const targetUrl = asset.publicUrl || (await storage.getSignedOrPublicUrl(asset.storageKey));
      if (!targetUrl) {
        res.status(404).json({ error: 'Cloud media URL unavailable.' });
        return;
      }
      res.redirect(302, targetUrl);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Streaming failed.' });
    }
  });

  // --- TTS Endpoints ---
  app.get('/api/tts/voices', (_req, res) => {
    const info = getActiveTtsProviderInfo();
    res.json({
      provider: info.provider,
      configured: info.configured,
      voices: info.availableVoices,
      cachedAssetsCount: listTtsAssetsCount(),
    });
  });

  app.post('/api/tts/synthesize', ttsLimiter, async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const accent = req.body?.accent === 'en-US' ? 'en-US' : 'en-GB';
      const voiceId = typeof req.body?.voiceId === 'string' ? req.body.voiceId.trim() : undefined;
      const speed = typeof req.body?.speed === 'number' ? req.body.speed : 1;
      const linkedEntityType =
        typeof req.body?.linkedEntityType === 'string' ? req.body.linkedEntityType.slice(0, 40) : null;
      const linkedEntityId =
        typeof req.body?.linkedEntityId === 'string' && SAFE_ID_RE.test(req.body.linkedEntityId)
          ? req.body.linkedEntityId
          : null;
      if (!text || text.length > 1800) {
        res.status(400).json({ error: 'Provide text between 1 and 1800 characters.' });
        return;
      }
      const result = await synthesizeSpeechCached({
        text,
        accent,
        voiceId,
        speed,
        linkedEntityType,
        linkedEntityId,
      });
      res.json({
        cached: result.cached,
        provider: result.provider,
        model: result.model,
        voiceId: result.voiceId,
        accent: result.accent,
        assetId: result.mediaAsset.id,
        streamUrl: result.mediaAsset.streamUrl,
        sizeBytes: result.mediaAsset.sizeBytes,
      });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message, fallback: 'browser_speech' });
        return;
      }
      if (error instanceof TtsNotConfiguredError) {
        res.status(503).json({ error: error.message, fallback: 'browser_speech' });
        return;
      }
      res.status(502).json({
        error: error instanceof Error ? error.message : 'TTS synthesis failed.',
        fallback: 'browser_speech',
      });
    }
  });

  app.post('/api/tts/synthesize-dialogue', ttsLimiter, async (req, res) => {
    try {
      const rawLines = Array.isArray(req.body?.lines) ? req.body.lines : [];
      const lines = rawLines
        .map((l: unknown) => {
          const item = l as { speaker?: unknown; text?: unknown };
          return {
            speaker: typeof item?.speaker === 'string' ? item.speaker : 'Speaker',
            text: typeof item?.text === 'string' ? item.text : '',
          };
        })
        .filter((l: { text: string }) => l.text.trim().length > 0);
      const accent = req.body?.accent === 'en-US' ? 'en-US' : 'en-GB';
      if (lines.length === 0) {
        res.status(400).json({ error: 'Provide at least one dialogue segment.' });
        return;
      }
      const result = await synthesizeDialogueCached({ lines, accent });
      res.json({
        cached: result.cached,
        provider: result.provider,
        model: result.model,
        assetId: result.mediaAsset.id,
        streamUrl: result.mediaAsset.streamUrl,
        sizeBytes: result.mediaAsset.sizeBytes,
      });
    } catch (error) {
      if (error instanceof BudgetLimitExceededError) {
        res.status(429).json({ error: error.message, fallback: 'browser_speech' });
        return;
      }
      if (error instanceof TtsNotConfiguredError) {
        res.status(503).json({ error: error.message, fallback: 'browser_speech' });
        return;
      }
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Dialogue TTS synthesis failed.',
        fallback: 'browser_speech',
      });
    }
  });

  // --- Admin Auth Endpoints ---
  app.get('/api/admin/auth/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/auth/setup', adminAuthLimiter, (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = claimFirstRunAdminPassword(password);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ token: result.token, expiresAt: result.expiresAt });
  });

  app.post('/api/admin/auth/login', adminAuthLimiter, (req, res) => {
    const secret = typeof req.body?.secret === 'string' ? req.body.secret : '';
    const result = loginAdmin(secret);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({ token: result.token, expiresAt: result.expiresAt });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    logoutAdminToken(req);
    res.json({ ok: true });
  });

  // --- Protected Admin Endpoints (strict server-side auth required) ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const eco = getEcosystemOverview();
    const videos = listEnrichedVideos();
    const listening = enrichListeningItems(getListeningMaterialsFromDb());
    const reading = getReadingMaterialsFromDb();
    const storageStats = computeLocalStorageStats();
    const usage = getApiUsageSummary();
    const errorLogs = getSystemLogs({ level: 'error', limit: 20 });
    const quality = runQualityAudit(false).summary;

    res.json({
      ecosystem: eco,
      integrations: listIntegrationStatuses(),
      mediaCounts: {
        videosTotal: videos.length,
        videosReady: videos.filter((v) => v.status === 'ready').length,
        listeningTotal: listening.length,
        listeningAudioReady: listening.filter((l) => l.audioStatus === 'audio_ready').length,
        readingTotal: reading.length,
        ttsCachedFiles: listTtsAssetsCount(),
        storageFiles: storageStats.totalFiles,
        storageBytes: storageStats.totalBytes,
      },
      quality,
      errorsCount: errorLogs.length,
      usage: { totalCalls: usage.totalCalls, estimatedCostUsd: usage.estimatedCostUsd },
      budget: getBudgetStatus(),
    });
  });

  app.get('/api/admin/integrations', requireAdmin, (_req, res) => {
    res.json({ integrations: listIntegrationStatuses() });
  });

  app.post('/api/admin/integrations/test', requireAdmin, async (req, res) => {
    try {
      const rawId = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
      if (rawId) {
        if (!VALID_SLOTS.has(rawId as IntegrationSlotId)) {
          res.status(400).json({ error: 'Invalid integration slot ID.' });
          return;
        }
        const single = await testIntegrationSlot(rawId as IntegrationSlotId);
        res.json({ integrations: listIntegrationStatuses(), tested: single });
        return;
      }
      const all = await testAllIntegrations();
      res.json({ integrations: all });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Integration probe failed.' });
    }
  });

  app.get('/api/admin/storage', requireAdmin, (_req, res) => {
    const assets = listMediaAssets({ limit: 200 });
    const disk = computeLocalStorageStats();
    const dbKeys = new Set(assets.filter((a) => a.storageProvider === 'local_disk').map((a) => a.storageKey));
    const orphanKeys = disk.relativeKeys.filter((k) => !dbKeys.has(k));
    res.json({
      activeAdapter: getActiveStorageAdapter().id,
      totalFiles: disk.totalFiles,
      totalBytes: disk.totalBytes,
      byFolder: disk.byFolder,
      orphanKeys,
      assets,
    });
  });

  app.delete('/api/admin/media/:assetId', requireAdmin, async (req, res) => {
    try {
      const assetId = String(req.params.assetId ?? '').trim();
      if (!SAFE_ID_RE.test(assetId)) {
        res.status(400).json({ error: 'Invalid media asset ID.' });
        return;
      }
      const asset = getMediaAssetById(assetId);
      if (!asset) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }
      const storage = asset.storageProvider === 'local_disk' ? getLocalDiskAdapter() : getActiveStorageAdapter();
      await storage.deleteObject(asset.storageKey).catch(() => false);
      deleteMediaAssetRow(assetId);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Delete failed.' });
    }
  });

  app.get('/api/admin/videos', requireAdmin, (_req, res) => {
    res.json({ items: listEnrichedVideos() });
  });

  // Binary upload route scoped with express.raw (supports real MP4/WebM/MOV up to 100MB!)
  app.post(
    '/api/admin/videos/:videoId/upload',
    requireAdmin,
    express.raw({
      type: ['video/mp4', 'video/webm', 'video/quicktime', 'application/octet-stream'],
      limit: `${Math.round(MAX_VIDEO_BYTES / (1024 * 1024))}mb`,
    }),
    async (req, res) => {
      try {
        const videoId = String(req.params.videoId ?? '').trim();
        if (!SAFE_ID_RE.test(videoId)) {
          res.status(400).json({ error: 'Invalid video ID.' });
          return;
        }
        const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const headerMime = String(req.headers['x-file-mime'] || req.headers['content-type'] || 'video/mp4');
        const originalName = sanitizeFilename(String(req.headers['x-filename'] || `${videoId}.mp4`));
        const result = await attachUploadedVideoFile({
          videoId,
          fileBuffer: buf,
          originalName,
          mimeType: headerMime,
        });
        res.status(201).json(result);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Video upload failed.';
        res.status(400).json({ error: msg });
      }
    }
  );

  app.post('/api/admin/videos/:videoId/subtitles', requireAdmin, async (req, res) => {
    try {
      const videoId = String(req.params.videoId ?? '').trim();
      if (!SAFE_ID_RE.test(videoId)) {
        res.status(400).json({ error: 'Invalid video ID.' });
        return;
      }
      const content = typeof req.body?.content === 'string' ? req.body.content : '';
      const originalName = sanitizeFilename(String(req.body?.filename || `${videoId}.vtt`));
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'text/vtt';
      if (!content.trim()) {
        res.status(400).json({ error: 'Subtitle content is required (.vtt or .srt).' });
        return;
      }
      const result = await attachUploadedSubtitleFile({ videoId, content, originalName, mimeType });
      res.status(201).json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Subtitle upload failed.' });
    }
  });

  app.post('/api/admin/videos/:videoId/build-free', requireAdmin, async (req, res) => {
    try {
      const videoId = String(req.params.videoId ?? '').trim();
      if (!SAFE_ID_RE.test(videoId)) {
        res.status(400).json({ error: 'Invalid video ID.' });
        return;
      }
      const result = await runWithJobLock(`freevid:${videoId}`, () => buildFreeVideoLesson(videoId));
      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Free video build failed.' });
    }
  });

  app.post('/api/admin/videos/:videoId/link-youtube', requireAdmin, (req, res) => {
    try {
      const videoId = String(req.params.videoId ?? '').trim();
      if (!SAFE_ID_RE.test(videoId)) {
        res.status(400).json({ error: 'Invalid video ID.' });
        return;
      }
      const url = typeof req.body?.url === 'string' ? req.body.url : '';
      const result = attachYouTubeLink(videoId, url);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid YouTube URL.' });
    }
  });

  app.post('/api/admin/videos/:videoId/generate', requireAdmin, async (req, res) => {
    try {
      const videoId = String(req.params.videoId ?? '').trim();
      if (!SAFE_ID_RE.test(videoId)) {
        res.status(400).json({ error: 'Invalid video ID.' });
        return;
      }
      const out = await queueAiVideoGeneration(videoId);
      res.status(503).json(out);
    } catch (error) {
      res.status(404).json({ error: error instanceof Error ? error.message : 'Video spec not found.' });
    }
  });

  // --- Admin Listening Audio Actions ---
  app.get('/api/admin/listening', requireAdmin, (_req, res) => {
    res.json({ items: enrichListeningItems(getListeningMaterialsFromDb()) });
  });

  app.post('/api/admin/listening/:id/synthesize', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!SAFE_ID_RE.test(id)) {
        res.status(400).json({ error: 'Invalid listening ID.' });
        return;
      }
      const item = getListeningMaterialByIdFromDb(id);
      if (!item) {
        res.status(404).json({ error: 'Listening material not found.' });
        return;
      }
      const uniqueSpeakers = new Set(item.segments.map((s) => s.speaker));
      let mediaAssetId: string;
      let streamUrl: string;
      let cached = false;

      if (uniqueSpeakers.size >= 2) {
        const dlg = await synthesizeDialogueCached({
          lines: item.segments.map((s) => ({ speaker: s.speaker, text: s.textEn })),
          accent: item.accent,
          linkedEntityType: 'listening',
          linkedEntityId: item.id,
          title: `Listening: ${item.title.en}`,
        });
        mediaAssetId = dlg.mediaAsset.id;
        streamUrl = dlg.mediaAsset.streamUrl;
        cached = dlg.cached;
      } else {
        const joined = item.segments.map((s) => s.textEn).join(' ');
        const single = await synthesizeSpeechCached({
          text: joined,
          accent: item.accent,
          linkedEntityType: 'listening',
          linkedEntityId: item.id,
          title: `Listening: ${item.title.en}`,
        });
        mediaAssetId = single.mediaAsset.id;
        streamUrl = single.mediaAsset.streamUrl;
        cached = single.cached;
      }

      linkListeningAudioAsset(item.id, mediaAssetId, 'audio_ready');
      res.json({ ok: true, cached, mediaAssetId, streamUrl, audioStatus: 'audio_ready' });
    } catch (error) {
      if (error instanceof TtsNotConfiguredError) {
        res.status(503).json({ error: error.message });
        return;
      }
      res.status(502).json({ error: error instanceof Error ? error.message : 'Listening synthesis failed.' });
    }
  });

  app.post(
    '/api/admin/listening/:id/upload',
    requireAdmin,
    express.raw({
      type: ['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/webm', 'audio/mp4', 'application/octet-stream'],
      limit: `${Math.round(MAX_AUDIO_BYTES / (1024 * 1024))}mb`,
    }),
    async (req, res) => {
      try {
        const id = String(req.params.id ?? '').trim();
        if (!SAFE_ID_RE.test(id)) {
          res.status(400).json({ error: 'Invalid listening ID.' });
          return;
        }
        const item = getListeningMaterialByIdFromDb(id);
        if (!item) {
          res.status(404).json({ error: 'Listening material not found.' });
          return;
        }
        const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const mime = normalizeMediaMime(String(req.headers['x-file-mime'] || req.headers['content-type'] || 'audio/mpeg'));
        if (!ALLOWED_AUDIO_MIMES.has(mime) || buf.length === 0) {
          res.status(400).json({ error: `Unsupported or empty audio upload (${mime}).` });
          return;
        }
        const ext = extensionForMime(mime);
        const storage = getActiveStorageAdapter();
        const stored = await storage.putObject(`audio/${id}/${Date.now()}${ext}`, buf, mime);
        const localPath = storage.getLocalPath(stored.storageKey);
        const probed = localPath ? await probeMediaFile(localPath) : { durationSec: null };
        const asset = insertMediaAsset({
          title: `Audio: ${item.title.en}`,
          assetType: 'audio',
          mimeType: mime,
          sizeBytes: stored.sizeBytes,
          storageProvider: stored.provider,
          storageKey: stored.storageKey,
          publicUrl: stored.publicUrl,
          linkedEntityType: 'listening',
          linkedEntityId: id,
          status: 'ready',
          sha256: stored.sha256,
          durationSec: probed.durationSec,
        });
        linkListeningAudioAsset(id, asset.id, 'audio_ready');
        res.status(201).json({ ok: true, asset, audioStatus: 'audio_ready' });
      } catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : 'Audio upload failed.' });
      }
    }
  );

  // --- Admin Content Quality, Lessons, Logs & Usage ---
  app.get('/api/admin/lessons', requireAdmin, (req, res) => {
    const db = ensureMediaSchema();
    const level = typeof req.query.level === 'string' && req.query.level.trim() ? req.query.level.trim() : null;
    const status = typeof req.query.status === 'string' && req.query.status.trim() ? req.query.status.trim() : null;
    const clauses: string[] = [];
    const params: string[] = [];
    if (level) {
      clauses.push('level_code = ?');
      params.push(level);
    }
    if (status) {
      clauses.push('status = ?');
      params.push(status);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT id, level_code, module_id, title_ru, title_en, status, quality_status, quality_score, version, updated_at
         FROM lessons ${where} ORDER BY global_order ASC LIMIT 120`
      )
      .all(...params) as Record<string, unknown>[];
    res.json({
      items: rows.map((r) => ({
        id: String(r.id),
        levelCode: String(r.level_code),
        moduleId: String(r.module_id),
        titleRu: String(r.title_ru),
        titleEn: String(r.title_en),
        status: String(r.status),
        qualityStatus: String(r.quality_status ?? 'draft'),
        qualityScore: typeof r.quality_score === 'number' ? r.quality_score : null,
        version: Number(r.version ?? 1),
        updatedAt: String(r.updated_at),
      })),
    });
  });

  app.get('/api/admin/quality', requireAdmin, (_req, res) => {
    res.json(runQualityAudit(false));
  });

  app.post('/api/admin/quality/audit', requireAdmin, (_req, res) => {
    const audit = runQualityAudit(true);
    res.json(audit);
  });

  app.post('/api/admin/lessons/batch-generate', requireAdmin, async (req, res) => {
    const count = Math.max(1, Math.min(5, Math.round(Number(req.body?.count ?? 2))));
    try {
      const result = await runWithJobLock('batch-lessons', async () => {
        const db = getEcosystemDb();
        const rows = db
          .prepare("SELECT id FROM lessons WHERE status = 'syllabus' ORDER BY global_order ASC LIMIT ?")
          .all(count) as Array<{ id: string }>;
        const done: Array<{ id: string; score: number; qualityStatus: string }> = [];
        const failed: Array<{ id: string; error: string }> = [];
        for (const r of rows) {
          try {
            const lesson = await generateAndPersistLesson(r.id);
            const report = evaluateLessonQuality(lesson);
            saveLessonQuality(lesson.id, report.score, report.qualityStatus, report.issues.join('; '));
            done.push({ id: lesson.id, score: report.score, qualityStatus: report.qualityStatus });
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Generation failed';
            failed.push({ id: r.id, error: msg });
            logSystemEvent('error', 'batch_author', `Failed lesson ${r.id}: ${msg}`);
          }
        }
        return { generated: done, failed };
      });
      res.json(result);
    } catch (error) {
      res.status(502).json({ error: error instanceof Error ? error.message : 'Batch generation failed.' });
    }
  });

  app.get('/api/admin/logs', requireAdmin, (req, res) => {
    const level = typeof req.query.level === 'string' ? req.query.level : undefined;
    res.json({
      logs: getSystemLogs({ level, limit: 100 }),
      jobs: listGenerationJobs(40),
    });
  });

  app.get('/api/admin/usage', requireAdmin, (_req, res) => {
    res.json({
      ...getApiUsageSummary(),
      budget: getBudgetStatus(),
    });
  });
}
