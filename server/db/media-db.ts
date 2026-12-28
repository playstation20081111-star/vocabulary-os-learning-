import type { DatabaseSync } from 'node:sqlite';
import type {
  IntegrationConnectionState,
  IntegrationSlotId,
  MediaAssetRecord,
  VideoPipelineStatus,
  VideoProgressRecord,
} from '../../src/contracts/ecosystem.ts';
import { getEcosystemDb } from './ecosystem-db.ts';
import { makeStableId, redactSecrets } from '../services/reliability.ts';

let migrated = false;

function hasColumn(db: DatabaseSync, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some((r) => r.name === column);
}

export function ensureMediaSchema(): DatabaseSync {
  const db = getEcosystemDb();
  if (migrated) return db;

  db.exec(`
    CREATE TABLE IF NOT EXISTS integration_checks (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      last_checked_at TEXT,
      latency_ms INTEGER,
      last_error TEXT,
      usage_hint TEXT,
      details_json TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      asset_type TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      storage_provider TEXT NOT NULL,
      storage_key TEXT NOT NULL,
      public_url TEXT,
      linked_entity_type TEXT,
      linked_entity_id TEXT,
      status TEXT NOT NULL DEFAULT 'ready',
      sha256 TEXT NOT NULL,
      duration_sec REAL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tts_assets (
      cache_key TEXT PRIMARY KEY,
      media_asset_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      voice_id TEXT NOT NULL,
      accent TEXT NOT NULL,
      speed REAL NOT NULL,
      text_preview TEXT NOT NULL,
      char_count INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (media_asset_id) REFERENCES media_assets(id)
    );

    CREATE TABLE IF NOT EXISTS api_usage_logs (
      id TEXT PRIMARY KEY,
      service TEXT NOT NULL,
      provider TEXT NOT NULL,
      operation TEXT NOT NULL,
      model TEXT,
      units REAL NOT NULL DEFAULT 0,
      estimated_cost_usd REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      latency_ms INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_logs (
      id TEXT PRIMARY KEY,
      level TEXT NOT NULL,
      component TEXT NOT NULL,
      message TEXT NOT NULL,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS generation_jobs (
      id TEXT PRIMARY KEY,
      job_type TEXT NOT NULL,
      entity_id TEXT,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      error_message TEXT,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_versions (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      quality_score INTEGER NOT NULL,
      quality_status TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_credentials (
      id TEXT PRIMARY KEY,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS video_progress (
      video_id TEXT PRIMARY KEY,
      last_position_sec REAL NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      quiz_score REAL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS word_enrich_cache (
      cache_key TEXT PRIMARY KEY,
      english TEXT NOT NULL,
      accent TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_linked ON media_assets(linked_entity_type, linked_entity_id);
    CREATE INDEX IF NOT EXISTS idx_usage_created ON api_usage_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_syslogs_created ON system_logs(level, created_at);
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON generation_jobs(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_versions_entity ON content_versions(entity_type, entity_id);
  `);

  // Additive column upgrades on existing tables (preserving all seeded & user-generated data!)
  if (!hasColumn(db, 'lessons', 'quality_status')) {
    db.exec("ALTER TABLE lessons ADD COLUMN quality_status TEXT NOT NULL DEFAULT 'draft'");
  }
  if (!hasColumn(db, 'lessons', 'quality_score')) {
    db.exec('ALTER TABLE lessons ADD COLUMN quality_score INTEGER');
  }
  if (!hasColumn(db, 'lessons', 'version')) {
    db.exec('ALTER TABLE lessons ADD COLUMN version INTEGER NOT NULL DEFAULT 1');
  }
  if (!hasColumn(db, 'video_specs', 'media_asset_id')) {
    db.exec('ALTER TABLE video_specs ADD COLUMN media_asset_id TEXT');
  }
  if (!hasColumn(db, 'video_specs', 'subtitle_asset_id')) {
    db.exec('ALTER TABLE video_specs ADD COLUMN subtitle_asset_id TEXT');
  }
  if (!hasColumn(db, 'video_specs', 'poster_url')) {
    db.exec('ALTER TABLE video_specs ADD COLUMN poster_url TEXT');
  }
  if (!hasColumn(db, 'video_specs', 'updated_at')) {
    db.exec('ALTER TABLE video_specs ADD COLUMN updated_at TEXT');
  }
  if (!hasColumn(db, 'listening_materials', 'audio_asset_id')) {
    db.exec('ALTER TABLE listening_materials ADD COLUMN audio_asset_id TEXT');
  }
  if (!hasColumn(db, 'listening_materials', 'audio_status')) {
    db.exec("ALTER TABLE listening_materials ADD COLUMN audio_status TEXT NOT NULL DEFAULT 'audio_pending'");
  }

  // Mark authored lessons as published if still draft
  db.exec(
    "UPDATE lessons SET quality_status = 'published', quality_score = 92 WHERE status = 'authored' AND quality_status = 'draft'"
  );

  migrated = true;
  return db;
}

export function resetMediaSchemaFlagForTest(): void {
  migrated = false;
}

// --- System Logs & API Usage Tracking ---
export function logSystemEvent(
  level: 'info' | 'warn' | 'error',
  component: string,
  message: string,
  meta: Record<string, unknown> = {}
): void {
  try {
    const db = ensureMediaSchema();
    db.prepare(
      'INSERT INTO system_logs (id, level, component, message, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      makeStableId('log'),
      level,
      component.slice(0, 60),
      redactSecrets(message).slice(0, 800),
      redactSecrets(JSON.stringify(meta)).slice(0, 1500),
      new Date().toISOString()
    );
  } catch {
    // Logging must never crash a request
  }
}

export function logApiUsage(input: {
  service: string;
  provider: string;
  operation: string;
  model?: string | null;
  units?: number;
  estimatedCostUsd?: number;
  status: 'ok' | 'error' | 'cache_hit';
  latencyMs?: number | null;
}): void {
  try {
    const db = ensureMediaSchema();
    db.prepare(
      `INSERT INTO api_usage_logs (
        id, service, provider, operation, model, units, estimated_cost_usd, status, latency_ms, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      makeStableId('use'),
      input.service,
      input.provider,
      input.operation,
      input.model ?? null,
      Number.isFinite(input.units) ? input.units ?? 0 : 0,
      Number.isFinite(input.estimatedCostUsd) ? input.estimatedCostUsd ?? 0 : 0,
      input.status,
      typeof input.latencyMs === 'number' ? Math.round(input.latencyMs) : null,
      new Date().toISOString()
    );
  } catch {
    // Non-fatal
  }
}

export function getSystemLogs(opts?: { level?: string; limit?: number }) {
  const db = ensureMediaSchema();
  const limit = Math.max(1, Math.min(200, opts?.limit ?? 80));
  const rows = (
    opts?.level
      ? db.prepare('SELECT * FROM system_logs WHERE level = ? ORDER BY created_at DESC LIMIT ?').all(opts.level, limit)
      : db.prepare('SELECT * FROM system_logs ORDER BY created_at DESC LIMIT ?').all(limit)
  ) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    level: String(r.level),
    component: String(r.component),
    message: String(r.message),
    meta: JSON.parse(String(r.meta_json || '{}')),
    createdAt: String(r.created_at),
  }));
}

export function getApiUsageSummary() {
  const db = ensureMediaSchema();
  const totals = db
    .prepare(
      `SELECT service, provider, status, COUNT(*) as calls,
              ROUND(SUM(units), 2) as units,
              ROUND(SUM(estimated_cost_usd), 5) as cost_usd,
              ROUND(AVG(latency_ms), 0) as avg_latency_ms
       FROM api_usage_logs
       GROUP BY service, provider, status
       ORDER BY calls DESC`
    )
    .all() as Record<string, unknown>[];
  const recent = db
    .prepare('SELECT * FROM api_usage_logs ORDER BY created_at DESC LIMIT 40')
    .all() as Record<string, unknown>[];
  const grandTotal = db
    .prepare(
      'SELECT COUNT(*) as calls, ROUND(COALESCE(SUM(estimated_cost_usd), 0), 5) as cost_usd FROM api_usage_logs'
    )
    .get() as { calls: number; cost_usd: number };
  return {
    totalCalls: Number(grandTotal.calls ?? 0),
    estimatedCostUsd: Number(grandTotal.cost_usd ?? 0),
    breakdown: totals.map((r) => ({
      service: String(r.service),
      provider: String(r.provider),
      status: String(r.status),
      calls: Number(r.calls),
      units: Number(r.units ?? 0),
      estimatedCostUsd: Number(r.cost_usd ?? 0),
      avgLatencyMs: r.avg_latency_ms != null ? Number(r.avg_latency_ms) : null,
    })),
    recent: recent.map((r) => ({
      id: String(r.id),
      service: String(r.service),
      provider: String(r.provider),
      operation: String(r.operation),
      model: r.model ? String(r.model) : null,
      units: Number(r.units ?? 0),
      estimatedCostUsd: Number(r.estimated_cost_usd ?? 0),
      status: String(r.status),
      latencyMs: r.latency_ms != null ? Number(r.latency_ms) : null,
      createdAt: String(r.created_at),
    })),
  };
}

// --- Integration Check Persistence ---
export function saveIntegrationCheck(record: {
  id: IntegrationSlotId;
  provider: string;
  status: IntegrationConnectionState;
  latencyMs: number | null;
  lastError: string | null;
  usageHint: string | null;
  details?: Record<string, string | number | boolean | null>;
}): void {
  const db = ensureMediaSchema();
  db.prepare(
    `INSERT OR REPLACE INTO integration_checks (
      id, provider, status, last_checked_at, latency_ms, last_error, usage_hint, details_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.provider,
    record.status,
    new Date().toISOString(),
    record.latencyMs,
    record.lastError ? redactSecrets(record.lastError).slice(0, 500) : null,
    record.usageHint,
    JSON.stringify(record.details ?? {})
  );
}

export function getSavedIntegrationChecks(): Map<string, Record<string, unknown>> {
  const db = ensureMediaSchema();
  const rows = db.prepare('SELECT * FROM integration_checks').all() as Record<string, unknown>[];
  return new Map(rows.map((r) => [String(r.id), r]));
}

// --- Media Assets CRUD ---
function rowToMediaAsset(row: Record<string, unknown>): MediaAssetRecord {
  const id = String(row.id);
  return {
    id,
    title: String(row.title),
    assetType: row.asset_type as MediaAssetRecord['assetType'],
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    storageProvider: String(row.storage_provider),
    storageKey: String(row.storage_key),
    publicUrl: row.public_url ? String(row.public_url) : null,
    streamUrl: `/api/media/${id}/stream`,
    linkedEntityType: row.linked_entity_type ? String(row.linked_entity_type) : null,
    linkedEntityId: row.linked_entity_id ? String(row.linked_entity_id) : null,
    status: (row.status as MediaAssetRecord['status']) ?? 'ready',
    sha256: String(row.sha256),
    durationSec: typeof row.duration_sec === 'number' ? row.duration_sec : null,
    createdAt: String(row.created_at),
  };
}

export function insertMediaAsset(input: {
  id?: string;
  title: string;
  assetType: MediaAssetRecord['assetType'];
  mimeType: string;
  sizeBytes: number;
  storageProvider: string;
  storageKey: string;
  publicUrl?: string | null;
  linkedEntityType?: string | null;
  linkedEntityId?: string | null;
  status?: MediaAssetRecord['status'];
  sha256: string;
  durationSec?: number | null;
}): MediaAssetRecord {
  const db = ensureMediaSchema();
  const id = input.id ?? makeStableId('med');
  const createdAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO media_assets (
      id, title, asset_type, mime_type, size_bytes, storage_provider, storage_key,
      public_url, linked_entity_type, linked_entity_id, status, sha256, duration_sec, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.title.slice(0, 140),
    input.assetType,
    input.mimeType,
    input.sizeBytes,
    input.storageProvider,
    input.storageKey,
    input.publicUrl ?? null,
    input.linkedEntityType ?? null,
    input.linkedEntityId ?? null,
    input.status ?? 'ready',
    input.sha256,
    input.durationSec ?? null,
    createdAt
  );
  return getMediaAssetById(id)!;
}

export function getMediaAssetById(id: string): MediaAssetRecord | null {
  const db = ensureMediaSchema();
  const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToMediaAsset(row) : null;
}

export function listMediaAssets(opts?: { assetType?: string; limit?: number }): MediaAssetRecord[] {
  const db = ensureMediaSchema();
  const limit = Math.max(1, Math.min(300, opts?.limit ?? 150));
  const rows = (
    opts?.assetType
      ? db
          .prepare('SELECT * FROM media_assets WHERE asset_type = ? ORDER BY created_at DESC LIMIT ?')
          .all(opts.assetType, limit)
      : db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC LIMIT ?').all(limit)
  ) as Record<string, unknown>[];
  return rows.map(rowToMediaAsset);
}

export function deleteMediaAssetRow(id: string): boolean {
  const db = ensureMediaSchema();
  db.prepare('DELETE FROM tts_assets WHERE media_asset_id = ?').run(id);
  const info = db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
  return Boolean(info.changes);
}

// --- TTS Cache Table ---
export function getCachedTtsAsset(cacheKey: string): {
  cacheKey: string;
  mediaAsset: MediaAssetRecord;
  provider: string;
  model: string;
  voiceId: string;
  accent: string;
} | null {
  const db = ensureMediaSchema();
  const row = db
    .prepare('SELECT * FROM tts_assets WHERE cache_key = ?')
    .get(cacheKey) as Record<string, unknown> | undefined;
  if (!row) return null;
  const mediaAsset = getMediaAssetById(String(row.media_asset_id));
  if (!mediaAsset) return null;
  return {
    cacheKey: String(row.cache_key),
    mediaAsset,
    provider: String(row.provider),
    model: String(row.model),
    voiceId: String(row.voice_id),
    accent: String(row.accent),
  };
}

export function saveTtsCacheRecord(input: {
  cacheKey: string;
  mediaAssetId: string;
  provider: string;
  model: string;
  voiceId: string;
  accent: string;
  speed: number;
  textPreview: string;
  charCount: number;
}): void {
  const db = ensureMediaSchema();
  db.prepare(
    `INSERT OR REPLACE INTO tts_assets (
      cache_key, media_asset_id, provider, model, voice_id, accent, speed, text_preview, char_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    input.cacheKey,
    input.mediaAssetId,
    input.provider,
    input.model,
    input.voiceId,
    input.accent,
    input.speed,
    input.textPreview.slice(0, 120),
    input.charCount,
    new Date().toISOString()
  );
}

export function listTtsAssetsCount(): number {
  const db = ensureMediaSchema();
  return (db.prepare('SELECT COUNT(*) as c FROM tts_assets').get() as { c: number }).c;
}

// --- Video Links, Status & Progress ---
export function updateVideoMediaLink(input: {
  videoId: string;
  status: VideoPipelineStatus;
  mediaAssetId?: string | null;
  subtitleAssetId?: string | null;
  posterUrl?: string | null;
  streamUrl?: string | null;
  durationSec?: number | null;
}): void {
  const db = ensureMediaSchema();
  const existing = db.prepare('SELECT * FROM video_specs WHERE id = ?').get(input.videoId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new Error('Video spec not found.');
  db.prepare(
    `UPDATE video_specs SET
      status = ?,
      media_asset_id = ?,
      subtitle_asset_id = ?,
      poster_url = ?,
      stream_url = ?,
      duration_sec = ?,
      updated_at = ?
     WHERE id = ?`
  ).run(
    input.status,
    input.mediaAssetId !== undefined ? input.mediaAssetId : (existing.media_asset_id as string | null),
    input.subtitleAssetId !== undefined ? input.subtitleAssetId : (existing.subtitle_asset_id as string | null),
    input.posterUrl !== undefined ? input.posterUrl : (existing.poster_url as string | null),
    input.streamUrl !== undefined ? input.streamUrl : (existing.stream_url as string | null),
    typeof input.durationSec === 'number' && input.durationSec > 0
      ? Math.round(input.durationSec)
      : Number(existing.duration_sec),
    new Date().toISOString(),
    input.videoId
  );
}

export function saveVideoProgress(input: {
  videoId: string;
  lastPositionSec: number;
  completed: boolean;
  quizScore?: number | null;
}): VideoProgressRecord {
  const db = ensureMediaSchema();
  const updatedAt = new Date().toISOString();
  db.prepare(
    `INSERT OR REPLACE INTO video_progress (video_id, last_position_sec, completed, quiz_score, updated_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    input.videoId,
    Math.max(0, input.lastPositionSec),
    input.completed ? 1 : 0,
    typeof input.quizScore === 'number' ? Math.max(0, Math.min(100, input.quizScore)) : null,
    updatedAt
  );
  return {
    videoId: input.videoId,
    lastPositionSec: Math.max(0, input.lastPositionSec),
    completed: input.completed,
    quizScore: typeof input.quizScore === 'number' ? input.quizScore : null,
    updatedAt,
  };
}

export function getVideoProgress(videoId: string): VideoProgressRecord | null {
  const db = ensureMediaSchema();
  const row = db.prepare('SELECT * FROM video_progress WHERE video_id = ?').get(videoId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  return {
    videoId: String(row.video_id),
    lastPositionSec: Number(row.last_position_sec),
    completed: Number(row.completed) === 1,
    quizScore: typeof row.quiz_score === 'number' ? row.quiz_score : null,
    updatedAt: String(row.updated_at),
  };
}

export function linkListeningAudioAsset(
  listeningId: string,
  mediaAssetId: string | null,
  audioStatus: 'audio_ready' | 'tts_fallback' | 'audio_pending'
): void {
  const db = ensureMediaSchema();
  db.prepare('UPDATE listening_materials SET audio_asset_id = ?, audio_status = ? WHERE id = ?').run(
    mediaAssetId,
    audioStatus,
    listeningId
  );
}

// --- Generation Jobs ---
export function createGenerationJob(input: {
  jobType: string;
  entityId?: string | null;
  provider: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  errorMessage?: string | null;
  meta?: Record<string, unknown>;
}): string {
  const db = ensureMediaSchema();
  const id = makeStableId('job');
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO generation_jobs (id, job_type, entity_id, provider, status, error_message, meta_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.jobType,
    input.entityId ?? null,
    input.provider,
    input.status,
    input.errorMessage ? redactSecrets(input.errorMessage).slice(0, 500) : null,
    JSON.stringify(input.meta ?? {}),
    now,
    now
  );
  return id;
}

export function updateGenerationJob(
  id: string,
  status: 'queued' | 'running' | 'completed' | 'failed',
  errorMessage?: string | null,
  meta?: Record<string, unknown>
): void {
  const db = ensureMediaSchema();
  const now = new Date().toISOString();
  if (meta) {
    db.prepare(
      'UPDATE generation_jobs SET status = ?, error_message = ?, meta_json = ?, updated_at = ? WHERE id = ?'
    ).run(status, errorMessage ? redactSecrets(errorMessage).slice(0, 500) : null, JSON.stringify(meta), now, id);
  } else {
    db.prepare('UPDATE generation_jobs SET status = ?, error_message = ?, updated_at = ? WHERE id = ?').run(
      status,
      errorMessage ? redactSecrets(errorMessage).slice(0, 500) : null,
      now,
      id
    );
  }
}

export function listGenerationJobs(limit = 40) {
  const db = ensureMediaSchema();
  const rows = db
    .prepare('SELECT * FROM generation_jobs ORDER BY created_at DESC LIMIT ?')
    .all(Math.max(1, Math.min(120, limit))) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    jobType: String(r.job_type),
    entityId: r.entity_id ? String(r.entity_id) : null,
    provider: String(r.provider),
    status: String(r.status),
    errorMessage: r.error_message ? String(r.error_message) : null,
    meta: JSON.parse(String(r.meta_json || '{}')),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

// --- Content Quality & Versioning ---
export function saveLessonQuality(
  lessonId: string,
  score: number,
  qualityStatus: 'draft' | 'needs_review' | 'published',
  notes = ''
): number {
  const db = ensureMediaSchema();
  const row = db.prepare('SELECT version FROM lessons WHERE id = ?').get(lessonId) as
    | { version?: number }
    | undefined;
  const nextVersion = Number(row?.version ?? 1);
  db.prepare('UPDATE lessons SET quality_score = ?, quality_status = ? WHERE id = ?').run(
    score,
    qualityStatus,
    lessonId
  );
  db.prepare(
    `INSERT INTO content_versions (id, entity_type, entity_id, version, quality_score, quality_status, notes, created_at)
     VALUES (?, 'lesson', ?, ?, ?, ?, ?, ?)`
  ).run(makeStableId('ver'), lessonId, nextVersion, score, qualityStatus, notes.slice(0, 400), new Date().toISOString());
  return nextVersion;
}

// --- Admin Credentials (one-time first-run setup when ADMIN_API_TOKEN is unset) ---
export function getAdminCredential(): { salt: string; hash: string } | null {
  const db = ensureMediaSchema();
  const row = db.prepare("SELECT password_salt, password_hash FROM admin_credentials WHERE id = 'primary'").get() as
    | { password_salt: string; password_hash: string }
    | undefined;
  return row ? { salt: row.password_salt, hash: row.password_hash } : null;
}

export function claimAdminCredentialOnce(salt: string, hash: string): boolean {
  const db = ensureMediaSchema();
  const info = db
    .prepare(
      "INSERT OR IGNORE INTO admin_credentials (id, password_salt, password_hash, created_at) VALUES ('primary', ?, ?, ?)"
    )
    .run(salt, hash, new Date().toISOString());
  return Boolean(info.changes);
}

// --- Persistent Word Enrichment Cache ($0 repeat lookups) ---
export interface CachedEnrichedWord {
  english: string;
  translationRu: string;
  translationUk: string;
  ipa: string;
  cefr: string;
  kind: string;
  pos: string;
  exampleEn: string;
  exampleRu: string;
  exampleUk: string;
}

function buildEnrichCacheKey(english: string, accent: 'en-GB' | 'en-US'): string {
  return `${accent}|${english.trim().toLowerCase()}`;
}

export function getCachedWordEnrichment(
  english: string,
  accent: 'en-GB' | 'en-US'
): CachedEnrichedWord | null {
  const db = ensureMediaSchema();
  const key = buildEnrichCacheKey(english, accent);
  const cachedRow = db
    .prepare('SELECT payload_json FROM word_enrich_cache WHERE cache_key = ?')
    .get(key) as { payload_json: string } | undefined;
  if (cachedRow?.payload_json) {
    try {
      return JSON.parse(cachedRow.payload_json) as CachedEnrichedWord;
    } catch {
      // Ignore corrupt cache row
    }
  }

  const normalized = english.trim().toLowerCase();
  const lexiconRow = db
    .prepare(
      `SELECT english, translation_ru, translation_uk, ipa, cefr, kind, pos, example_en, example_ru, example_uk
       FROM lexicon_entries
       WHERE LOWER(english) = ?
       LIMIT 1`
    )
    .get(normalized) as Record<string, unknown> | undefined;

  if (!lexiconRow) return null;
  return {
    english: String(lexiconRow.english),
    translationRu: String(lexiconRow.translation_ru),
    translationUk: String(lexiconRow.translation_uk),
    ipa: String(lexiconRow.ipa),
    cefr: String(lexiconRow.cefr),
    kind: String(lexiconRow.kind),
    pos: String(lexiconRow.pos),
    exampleEn: String(lexiconRow.example_en),
    exampleRu: String(lexiconRow.example_ru),
    exampleUk: String(lexiconRow.example_uk),
  };
}

export function saveCachedWordEnrichment(
  entry: CachedEnrichedWord,
  accent: 'en-GB' | 'en-US'
): void {
  try {
    const db = ensureMediaSchema();
    const key = buildEnrichCacheKey(entry.english, accent);
    db.prepare(
      `INSERT OR REPLACE INTO word_enrich_cache (cache_key, english, accent, payload_json, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(key, entry.english, accent, JSON.stringify(entry), new Date().toISOString());
  } catch {
    // Non-fatal cache write
  }
}

