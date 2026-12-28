import type {
  AiTutorMessage,
  AiTutorMode,
  AiTutorReply,
  CorrectionIntensity,
  CourseCategory,
  CourseRecord,
  EcosystemOverview,
  FullLessonRecord,
  GrammarCategory,
  GrammarTopicRecord,
  LearningAnalyticsSummary,
  LevelRecord,
  LexiconCategory,
  LexiconEntryRecord,
  ListeningFormat,
  ListeningMaterialRecord,
  ModuleRecord,
  ReadingGenre,
  ReadingMaterialRecord,
  UserErrorRecord,
  VideoLessonSpec,
  VideoLessonType,
  WritingEvaluationResult,
} from '../contracts/ecosystem';
import type { CefrLevel, CurriculumLevel, UiLanguage } from '../contracts/models';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error((errBody as { error?: string }).error || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export function fetchEcosystemOverview(): Promise<EcosystemOverview> {
  return fetchJson<EcosystemOverview>('/api/ecosystem/overview');
}

export function fetchEcosystemLevels(): Promise<{ levels: LevelRecord[] }> {
  return fetchJson<{ levels: LevelRecord[] }>('/api/ecosystem/levels');
}

export function fetchEcosystemModules(level?: CurriculumLevel): Promise<{ modules: ModuleRecord[] }> {
  const qs = level ? `?level=${encodeURIComponent(level)}` : '';
  return fetchJson<{ modules: ModuleRecord[] }>(`/api/ecosystem/modules${qs}`);
}

export function fetchEcosystemLesson(lessonId: string): Promise<{ lesson: FullLessonRecord }> {
  return fetchJson<{ lesson: FullLessonRecord }>(`/api/ecosystem/lessons/${encodeURIComponent(lessonId)}`);
}

export function generateEcosystemLesson(lessonId: string): Promise<{ lesson: FullLessonRecord }> {
  return fetchJson<{ lesson: FullLessonRecord }>(
    `/api/ecosystem/lessons/${encodeURIComponent(lessonId)}/generate`,
    { method: 'POST' }
  );
}

export function fetchEcosystemCourses(category?: CourseCategory): Promise<{ courses: CourseRecord[] }> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  return fetchJson<{ courses: CourseRecord[] }>(`/api/ecosystem/courses${qs}`);
}

export interface CourseDetailResponse {
  course: CourseRecord;
  modules: ModuleRecord[];
  grammarTopics: GrammarTopicRecord[];
}

export function fetchEcosystemCourseDetail(courseId: string): Promise<CourseDetailResponse> {
  return fetchJson<CourseDetailResponse>(`/api/ecosystem/courses/${encodeURIComponent(courseId)}`);
}

export function fetchGrammarTopics(params?: {
  level?: CurriculumLevel;
  category?: GrammarCategory;
  q?: string;
}): Promise<{ topics: GrammarTopicRecord[] }> {
  const sp = new URLSearchParams();
  if (params?.level) sp.set('level', params.level);
  if (params?.category) sp.set('category', params.category);
  if (params?.q) sp.set('q', params.q);
  const qs = sp.toString();
  return fetchJson<{ topics: GrammarTopicRecord[] }>(`/api/ecosystem/grammar${qs ? `?${qs}` : ''}`);
}

export function fetchLexicon(params?: {
  category?: LexiconCategory;
  cefr?: CefrLevel;
  q?: string;
  limit?: number;
}): Promise<{ items: LexiconEntryRecord[]; total: number }> {
  const sp = new URLSearchParams();
  if (params?.category) sp.set('category', params.category);
  if (params?.cefr) sp.set('cefr', params.cefr);
  if (params?.q) sp.set('q', params.q);
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return fetchJson<{ items: LexiconEntryRecord[]; total: number }>(
    `/api/ecosystem/lexicon${qs ? `?${qs}` : ''}`
  );
}

export function fetchReadingMaterials(params?: {
  level?: CurriculumLevel;
  genre?: ReadingGenre;
  q?: string;
}): Promise<{ items: ReadingMaterialRecord[] }> {
  const sp = new URLSearchParams();
  if (params?.level) sp.set('level', params.level);
  if (params?.genre) sp.set('genre', params.genre);
  if (params?.q) sp.set('q', params.q);
  const qs = sp.toString();
  return fetchJson<{ items: ReadingMaterialRecord[] }>(
    `/api/ecosystem/reading${qs ? `?${qs}` : ''}`
  );
}

export function fetchListeningMaterials(params?: {
  level?: CurriculumLevel;
  format?: ListeningFormat;
  accent?: 'en-GB' | 'en-US';
  q?: string;
}): Promise<{ items: ListeningMaterialRecord[] }> {
  const sp = new URLSearchParams();
  if (params?.level) sp.set('level', params.level);
  if (params?.format) sp.set('format', params.format);
  if (params?.accent) sp.set('accent', params.accent);
  if (params?.q) sp.set('q', params.q);
  const qs = sp.toString();
  return fetchJson<{ items: ListeningMaterialRecord[] }>(
    `/api/ecosystem/listening${qs ? `?${qs}` : ''}`
  );
}

export function fetchVideoSpecs(params?: {
  level?: CurriculumLevel;
  type?: VideoLessonType;
}): Promise<{ items: VideoLessonSpec[] }> {
  const sp = new URLSearchParams();
  if (params?.level) sp.set('level', params.level);
  if (params?.type) sp.set('type', params.type);
  const qs = sp.toString();
  return fetchJson<{ items: VideoLessonSpec[] }>(`/api/ecosystem/videos${qs ? `?${qs}` : ''}`);
}

export function fetchUserErrors(resolved?: boolean): Promise<{ items: UserErrorRecord[] }> {
  const qs = typeof resolved === 'boolean' ? `?resolved=${resolved}` : '';
  return fetchJson<{ items: UserErrorRecord[] }>(`/api/ecosystem/errors${qs}`);
}

export function recordUserError(payload: {
  sourceType: UserErrorRecord['sourceType'];
  sourceId: string;
  cefr: CurriculumLevel;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
}): Promise<{ item: UserErrorRecord }> {
  return fetchJson<{ item: UserErrorRecord }>('/api/ecosystem/errors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function resolveUserError(id: string): Promise<{ item: UserErrorRecord }> {
  return fetchJson<{ item: UserErrorRecord }>(
    `/api/ecosystem/errors/${encodeURIComponent(id)}/resolve`,
    { method: 'POST' }
  );
}

export function recordLearningEvent(payload: {
  eventType:
    | 'reading_completed'
    | 'listening_completed'
    | 'writing_evaluated'
    | 'lesson_completed'
    | 'exam_completed'
    | 'error_resolved'
    | 'video_spec_practiced';
  entityId?: string;
  cefr?: CurriculumLevel;
  score?: number;
  meta?: Record<string, unknown>;
}): Promise<{ id: string; createdAt: string }> {
  return fetchJson<{ id: string; createdAt: string }>('/api/ecosystem/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchLearningAnalytics(): Promise<LearningAnalyticsSummary> {
  return fetchJson<LearningAnalyticsSummary>('/api/ecosystem/analytics');
}

export function fetchAiConversation(mode: AiTutorMode): Promise<{ messages: AiTutorMessage[] }> {
  return fetchJson<{ messages: AiTutorMessage[] }>(
    `/api/ecosystem/ai/conversations?mode=${encodeURIComponent(mode)}`
  );
}

export function clearAiConversation(mode: AiTutorMode): Promise<{ ok: boolean }> {
  return fetchJson<{ ok: boolean }>(
    `/api/ecosystem/ai/conversations?mode=${encodeURIComponent(mode)}`,
    { method: 'DELETE' }
  );
}

export function sendAiTutorMessage(payload: {
  mode: AiTutorMode;
  cefr: CurriculumLevel;
  intensity: CorrectionIntensity;
  uiLanguage: UiLanguage;
  message: string;
}): Promise<{ reply: AiTutorReply; userMsg: AiTutorMessage; assistantMsg: AiTutorMessage }> {
  return fetchJson('/api/ai/tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function evaluateWriting(payload: {
  cefr: CurriculumLevel;
  taskType: string;
  prompt: string;
  text: string;
  uiLanguage: UiLanguage;
}): Promise<{ evaluation: WritingEvaluationResult }> {
  return fetchJson('/api/ai/writing-evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

// --- Server-Side TTS & Video Progress ---
export function synthesizeServerSpeech(payload: {
  text: string;
  accent: 'en-GB' | 'en-US';
  voiceId?: string;
  speed?: number;
  linkedEntityType?: string;
  linkedEntityId?: string;
}): Promise<{
  cached: boolean;
  provider: string;
  model: string;
  voiceId: string;
  accent: 'en-GB' | 'en-US';
  assetId: string;
  streamUrl: string;
  sizeBytes: number;
}> {
  return fetchJson('/api/tts/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchVideoProgress(videoId: string): Promise<{
  progress: { videoId: string; lastPositionSec: number; completed: boolean; quizScore: number | null } | null;
}> {
  return fetchJson(`/api/ecosystem/videos/${encodeURIComponent(videoId)}/progress`);
}

export function saveVideoProgressApi(
  videoId: string,
  payload: { lastPositionSec: number; completed: boolean; quizScore?: number | null }
): Promise<{ ok?: boolean }> {
  return fetchJson(`/api/ecosystem/videos/${encodeURIComponent(videoId)}/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

// --- Protected Admin API (token held strictly in React memory) ---
function adminHeaders(token: string, extra?: Record<string, string>): Record<string, string> {
  return { Authorization: `Bearer ${token}`, ...(extra ?? {}) };
}

export function fetchAdminAuthStatus(): Promise<{
  envTokenConfigured: boolean;
  passwordClaimed: boolean;
  setupRequired: boolean;
  authMode: 'env_token' | 'claimed_password' | 'unclaimed_setup';
}> {
  return fetchJson('/api/admin/auth/status');
}

export function setupAdminPassword(password: string): Promise<{ token: string; expiresAt: string }> {
  return fetchJson('/api/admin/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
}

export function loginAdminApi(secret: string): Promise<{ token: string; expiresAt: string }> {
  return fetchJson('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret }),
  });
}

export function logoutAdminApi(token: string): Promise<{ ok: boolean }> {
  return fetchJson('/api/admin/auth/logout', {
    method: 'POST',
    headers: adminHeaders(token),
  });
}

export function fetchAdminOverview(token: string): Promise<Record<string, unknown>> {
  return fetchJson('/api/admin/overview', { headers: adminHeaders(token) });
}

export function testAdminIntegrations(
  token: string,
  id?: string
): Promise<{ integrations: import('../contracts/ecosystem').IntegrationStatusRecord[] }> {
  return fetchJson('/api/admin/integrations/test', {
    method: 'POST',
    headers: adminHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(id ? { id } : {}),
  });
}

export function fetchAdminStorage(token: string): Promise<{
  activeAdapter: string;
  totalFiles: number;
  totalBytes: number;
  byFolder: Record<string, { files: number; bytes: number }>;
  orphanKeys: string[];
  assets: import('../contracts/ecosystem').MediaAssetRecord[];
}> {
  return fetchJson('/api/admin/storage', { headers: adminHeaders(token) });
}

export function deleteAdminMedia(token: string, assetId: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/admin/media/${encodeURIComponent(assetId)}`, {
    method: 'DELETE',
    headers: adminHeaders(token),
  });
}

export function fetchAdminVideos(token: string): Promise<{ items: VideoLessonSpec[] }> {
  return fetchJson('/api/admin/videos', { headers: adminHeaders(token) });
}

export async function uploadAdminVideoFile(
  token: string,
  videoId: string,
  file: File
): Promise<{ video: VideoLessonSpec; mediaAsset: import('../contracts/ecosystem').MediaAssetRecord }> {
  const res = await fetch(`/api/admin/videos/${encodeURIComponent(videoId)}/upload`, {
    method: 'POST',
    headers: adminHeaders(token, {
      'Content-Type': file.type || 'video/mp4',
      'X-File-Mime': file.type || 'video/mp4',
      'X-Filename': file.name,
    }),
    body: file,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || `Upload failed (${res.status})`);
  return body as { video: VideoLessonSpec; mediaAsset: import('../contracts/ecosystem').MediaAssetRecord };
}

export function uploadAdminSubtitles(
  token: string,
  videoId: string,
  filename: string,
  content: string
): Promise<{ video: VideoLessonSpec }> {
  return fetchJson(`/api/admin/videos/${encodeURIComponent(videoId)}/subtitles`, {
    method: 'POST',
    headers: adminHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ filename, content, mimeType: filename.endsWith('.srt') ? 'application/x-subrip' : 'text/vtt' }),
  });
}

export function buildFreeAdminVideo(
  token: string,
  videoId: string
): Promise<{ video: VideoLessonSpec; durationSec: number; usedNeuralAudio: number; totalSlides: number }> {
  return fetchJson(`/api/admin/videos/${encodeURIComponent(videoId)}/build-free`, {
    method: 'POST',
    headers: adminHeaders(token),
  });
}

export function linkAdminYouTubeVideo(
  token: string,
  videoId: string,
  url: string
): Promise<{ video: VideoLessonSpec; youtubeId: string; embedUrl: string }> {
  return fetchJson(`/api/admin/videos/${encodeURIComponent(videoId)}/link-youtube`, {
    method: 'POST',
    headers: adminHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ url }),
  });
}

export function fetchAdminListening(token: string): Promise<{ items: ListeningMaterialRecord[] }> {
  return fetchJson('/api/admin/listening', { headers: adminHeaders(token) });
}

export function synthesizeAdminListening(
  token: string,
  listeningId: string
): Promise<{ ok: boolean; cached: boolean; streamUrl: string; audioStatus: string }> {
  return fetchJson(`/api/admin/listening/${encodeURIComponent(listeningId)}/synthesize`, {
    method: 'POST',
    headers: adminHeaders(token),
  });
}

export function runAdminQualityAudit(token: string): Promise<{
  summary: {
    totalLessons: number;
    authoredOrGenerated: number;
    published: number;
    needsReview: number;
    draftSyllabus: number;
    duplicatesFound: number;
    avgQualityScore: number;
  };
  reports: import('../contracts/ecosystem').ContentQualityReport[];
}> {
  return fetchJson('/api/admin/quality/audit', {
    method: 'POST',
    headers: adminHeaders(token),
  });
}

export function batchGenerateAdminLessons(
  token: string,
  count = 2
): Promise<{
  generated: Array<{ id: string; score: number; qualityStatus: string }>;
  failed: Array<{ id: string; error: string }>;
}> {
  return fetchJson('/api/admin/lessons/batch-generate', {
    method: 'POST',
    headers: adminHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ count }),
  });
}

export function fetchAdminLogs(token: string): Promise<{
  logs: Array<{ id: string; level: string; component: string; message: string; createdAt: string }>;
  jobs: Array<{ id: string; jobType: string; entityId: string | null; provider: string; status: string; errorMessage: string | null; createdAt: string }>;
}> {
  return fetchJson('/api/admin/logs', { headers: adminHeaders(token) });
}

export function fetchAdminUsage(token: string): Promise<{
  totalCalls: number;
  estimatedCostUsd: number;
  breakdown: Array<{ service: string; provider: string; status: string; calls: number; units: number; estimatedCostUsd: number; avgLatencyMs: number | null }>;
}> {
  return fetchJson('/api/admin/usage', { headers: adminHeaders(token) });
}


