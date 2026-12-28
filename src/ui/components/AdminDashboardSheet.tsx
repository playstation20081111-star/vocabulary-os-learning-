import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Film,
  HardDrive,
  Headphones,
  Link2,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import {
  batchGenerateAdminLessons,
  buildFreeAdminVideo,
  deleteAdminMedia,
  fetchAdminAuthStatus,
  fetchAdminListening,
  fetchAdminLogs,
  fetchAdminOverview,
  fetchAdminStorage,
  fetchAdminUsage,
  fetchAdminVideos,
  linkAdminYouTubeVideo,
  loginAdminApi,
  logoutAdminApi,
  runAdminQualityAudit,
  setupAdminPassword,
  synthesizeAdminListening,
  testAdminIntegrations,
  uploadAdminSubtitles,
  uploadAdminVideoFile,
} from '../../app/ecosystemApi';
import type {
  ContentQualityReport,
  IntegrationStatusRecord,
  ListeningMaterialRecord,
  MediaAssetRecord,
  VideoLessonSpec,
} from '../../contracts/ecosystem';
import { triggerHaptic } from '../../utils/haptics';
import { LiquidButton } from './LiquidButton';

interface AdminDashboardSheetProps {
  open: boolean;
  onClose: () => void;
}

type AdminTab = 'integrations' | 'videos' | 'audio' | 'quality' | 'storage' | 'logs';

export function AdminDashboardSheet({ open, onClose }: AdminDashboardSheetProps) {
  const { preferences } = useAuth();
  const lang = preferences.uiLanguage;

  // Token held STRICTLY in React memory (never localStorage / sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    envTokenConfigured: boolean;
    passwordClaimed: boolean;
    setupRequired: boolean;
    authMode: string;
  } | null>(null);
  const [secretInput, setSecretInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('integrations');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [ytEditingId, setYtEditingId] = useState<string | null>(null);
  const [ytUrlDraft, setYtUrlDraft] = useState('');

  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatusRecord[]>([]);
  const [videos, setVideos] = useState<VideoLessonSpec[]>([]);
  const [listening, setListening] = useState<ListeningMaterialRecord[]>([]);
  const [storage, setStorage] = useState<{
    activeAdapter: string;
    totalFiles: number;
    totalBytes: number;
    byFolder: Record<string, { files: number; bytes: number }>;
    orphanKeys: string[];
    assets: MediaAssetRecord[];
  } | null>(null);
  const [qualitySummary, setQualitySummary] = useState<{
    totalLessons: number;
    authoredOrGenerated: number;
    published: number;
    needsReview: number;
    draftSyllabus: number;
    duplicatesFound: number;
    avgQualityScore: number;
  } | null>(null);
  const [qualityReports, setQualityReports] = useState<ContentQualityReport[]>([]);
  const [logs, setLogs] = useState<
    Array<{ id: string; level: string; component: string; message: string; createdAt: string }>
  >([]);
  const [jobs, setJobs] = useState<
    Array<{
      id: string;
      jobType: string;
      entityId: string | null;
      provider: string;
      status: string;
      errorMessage: string | null;
      createdAt: string;
    }>
  >([]);
  const [usage, setUsage] = useState<{
    totalCalls: number;
    estimatedCostUsd: number;
    breakdown: Array<{
      service: string;
      provider: string;
      status: string;
      calls: number;
      units: number;
      estimatedCostUsd: number;
      avgLatencyMs: number | null;
    }>;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    fetchAdminAuthStatus()
      .then(setAuthStatus)
      .catch(() => {});
  }, [open]);

  const loadAll = async (activeToken: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const [ov, vids, lis, st, lg, us] = await Promise.all([
        fetchAdminOverview(activeToken),
        fetchAdminVideos(activeToken),
        fetchAdminListening(activeToken),
        fetchAdminStorage(activeToken),
        fetchAdminLogs(activeToken),
        fetchAdminUsage(activeToken),
      ]);
      setOverview(ov);
      setIntegrations((ov.integrations as IntegrationStatusRecord[]) ?? []);
      setVideos(vids.items);
      setListening(lis.items);
      setStorage(st);
      setLogs(lg.logs);
      setJobs(lg.jobs);
      setUsage(us);
      setQualitySummary(
        (ov.quality as typeof qualitySummary) ?? null
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open && token) {
      void loadAll(token);
    }
  }, [open, token]);

  if (!open) return null;

  const t = {
    title: lang === 'uk' ? 'Панель адміністратора' : lang === 'ru' ? 'Панель администратора' : 'Admin Dashboard',
    setupTitle:
      lang === 'uk'
        ? 'Створіть пароль адміністратора (1-й запуск)'
        : lang === 'ru'
        ? 'Создайте пароль администратора (1-й запуск)'
        : 'Create Admin Password (First Run)',
    loginTitle:
      lang === 'uk' ? 'Вхід до Адмін-панелі' : lang === 'ru' ? 'Вход в Админ-панель' : 'Admin Sign-In',
    unlockBtn: lang === 'uk' ? 'Увійти' : lang === 'ru' ? 'Войти' : 'Unlock',
    setupBtn: lang === 'uk' ? 'Зберегти пароль' : lang === 'ru' ? 'Сохранить пароль' : 'Claim Admin Access',
    testAll: lang === 'uk' ? 'Перевірити все' : lang === 'ru' ? 'Проверить все' : 'Test All',
    uploadVideo: lang === 'uk' ? 'Завантажити MP4' : lang === 'ru' ? 'Загрузить MP4' : 'Upload MP4',
    buildFree: lang === 'uk' ? 'Зібрати ($0)' : lang === 'ru' ? 'Собрать ($0)' : 'Build ($0)',
    uploadSubs: lang === 'uk' ? '+ .vtt/.srt' : lang === 'ru' ? '+ .vtt/.srt' : '+ .vtt/.srt',
    synthAudio: lang === 'uk' ? 'Згенерувати WAV' : lang === 'ru' ? 'Озвучить (WAV)' : 'Synthesize WAV',
    runAudit: lang === 'uk' ? 'Перевірити якість' : lang === 'ru' ? 'Аудит качества' : 'Run Quality Audit',
    batchGen: lang === 'uk' ? 'Згенерувати 2 уроки' : lang === 'ru' ? 'Сгенерировать 2 урока' : 'Generate 2 Lessons',
    subsYes: lang === 'uk' ? 'Субтитри готові' : lang === 'ru' ? 'Субтитры готовы' : 'Subtitles attached',
    subsNo: lang === 'uk' ? 'Без субтитрів' : lang === 'ru' ? 'Без субтитров' : 'No subtitles',
    kpiVideo: lang === 'uk' ? 'Відео' : lang === 'ru' ? 'Видео' : 'Video',
    kpiAudio: lang === 'uk' ? 'Аудіо' : lang === 'ru' ? 'Аудио' : 'Audio',
    kpiCache: lang === 'uk' ? 'TTS-кеш' : lang === 'ru' ? 'TTS-кэш' : 'TTS Cache',
    kpiDisk: lang === 'uk' ? 'Диск' : lang === 'ru' ? 'Диск' : 'Disk',
    tabVideo: lang === 'uk' ? 'Відео' : lang === 'ru' ? 'Видео' : 'Video',
    tabAudio: lang === 'uk' ? 'Аудіо' : lang === 'ru' ? 'Аудио' : 'Audio',
    tabQuality: lang === 'uk' ? 'Якість' : lang === 'ru' ? 'Качество' : 'Quality',
    tabStorage: lang === 'uk' ? 'Диск' : lang === 'ru' ? 'Диск' : 'Storage',
    tabLogs: lang === 'uk' ? 'Логи' : lang === 'ru' ? 'Логи' : 'Logs',
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = authStatus?.setupRequired
        ? await setupAdminPassword(secretInput)
        : await loginAdminApi(secretInput);
      setToken(res.token);
      setSecretInput('');
      triggerHaptic('success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
      triggerHaptic('error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) await logoutAdminApi(token).catch(() => {});
    setToken(null);
    setOverview(null);
    setIntegrations([]);
    onClose();
  };

  const handleTestIntegrations = async (id?: string) => {
    if (!token) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await testAdminIntegrations(token, id);
      setIntegrations(res.integrations);
      setNotice(id ? `Checked ${id}` : 'All integrations checked');
      triggerHaptic('success');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Test failed');
    } finally {
      setBusy(false);
    }
  };

  const handleVideoUpload = async (videoId: string, file: File | null) => {
    if (!token || !file) return;
    setBusy(true);
    setNotice(`Uploading ${file.name}...`);
    try {
      const res = await uploadAdminVideoFile(token, videoId, file);
      setVideos((prev) => prev.map((v) => (v.id === videoId ? res.video : v)));
      setNotice(`Video ready: ${res.video.title.en}`);
      triggerHaptic('success');
      await loadAll(token);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSubtitleUpload = async (videoId: string, file: File | null) => {
    if (!token || !file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const res = await uploadAdminSubtitles(token, videoId, file.name, text);
      setVideos((prev) => prev.map((v) => (v.id === videoId ? res.video : v)));
      setNotice(`Subtitles attached: ${file.name}`);
      triggerHaptic('success');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Subtitle upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleBuildFreeVideo = async (videoId: string) => {
    if (!token) return;
    setBusy(true);
    setNotice(
      lang === 'uk'
        ? 'Збираємо MP4 через FFmpeg + озвучку…'
        : lang === 'ru'
        ? 'Собираем MP4 через FFmpeg + озвучку…'
        : 'Rendering MP4 via FFmpeg + TTS…'
    );
    try {
      const res = await buildFreeAdminVideo(token, videoId);
      setVideos((prev) => prev.map((v) => (v.id === videoId ? res.video : v)));
      setNotice(
        lang === 'uk'
          ? `Готово: ${res.durationSec}с (${res.usedNeuralAudio}/${res.totalSlides} озвучено)`
          : lang === 'ru'
          ? `Готово: ${res.durationSec}с (${res.usedNeuralAudio}/${res.totalSlides} озвучено)`
          : `Ready: ${res.durationSec}s (${res.usedNeuralAudio}/${res.totalSlides} voiced)`
      );
      triggerHaptic('success');
      await loadAll(token);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Free video render failed');
    } finally {
      setBusy(false);
    }
  };

  const handleLinkYouTube = async (videoId: string) => {
    if (!token || !ytUrlDraft.trim()) return;
    setBusy(true);
    try {
      const res = await linkAdminYouTubeVideo(token, videoId, ytUrlDraft.trim());
      setVideos((prev) => prev.map((v) => (v.id === videoId ? res.video : v)));
      setYtEditingId(null);
      setYtUrlDraft('');
      setNotice(lang === 'uk' ? 'YouTube прикріплено' : lang === 'ru' ? 'YouTube прикреплён' : 'YouTube linked');
      triggerHaptic('success');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Invalid YouTube link');
    } finally {
      setBusy(false);
    }
  };

  const handleSynthesizeListening = async (id: string) => {
    if (!token) return;
    setBusy(true);
    setNotice('Synthesizing server WAV audio...');
    try {
      const res = await synthesizeAdminListening(token, id);
      setListening((prev) =>
        prev.map((l) => (l.id === id ? { ...l, audioStatus: 'audio_ready' } : l))
      );
      setNotice(res.cached ? `Audio ready (cached)` : `Generated real WAV audio`);
      triggerHaptic('success');
      await loadAll(token);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Synthesis failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRunAudit = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await runAdminQualityAudit(token);
      setQualitySummary(res.summary);
      setQualityReports(res.reports.slice(0, 40));
      setNotice(`Audit complete: ${res.summary.published} published, ${res.summary.needsReview} review`);
      triggerHaptic('success');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Audit failed');
    } finally {
      setBusy(false);
    }
  };

  const handleBatchGen = async () => {
    if (!token) return;
    setBusy(true);
    setNotice('Generating 2 syllabus lessons via Gemini...');
    try {
      const res = await batchGenerateAdminLessons(token, 2);
      setNotice(`Generated ${res.generated.length}, failed ${res.failed.length}`);
      await loadAll(token);
      triggerHaptic('success');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Batch generation failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!token) return;
    setBusy(true);
    try {
      await deleteAdminMedia(token, assetId);
      setNotice('Media asset removed');
      await loadAll(token);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const statusColor = (status: string) => {
    if (status === 'connected' || status === 'ready' || status === 'audio_ready' || status === 'published') {
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    }
    if (status === 'error' || status === 'failed' || status === 'needs_review') {
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
    }
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  };

  const mediaCounts = (overview?.mediaCounts ?? null) as {
    videosTotal: number;
    videosReady: number;
    listeningTotal: number;
    listeningAudioReady: number;
    readingTotal: number;
    ttsCachedFiles: number;
    storageFiles: number;
    storageBytes: number;
  } | null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-md sm:p-6">
      <div className="w-full max-w-[402px] sm:max-w-[560px] h-[93dvh] sm:h-[85dvh] rounded-t-[32px] sm:rounded-[32px] bg-[var(--canvas-base)] border border-[var(--glass-border)] shadow-2xl flex flex-col overflow-hidden">
        <header className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[var(--divider-hairline)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
            <h2 className="font-display text-[17.5px] font-bold text-[var(--ink-primary)] truncate">
              {t.title}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {token && (
              <LiquidButton
                variant="glass"
                haptic="light"
                aria-label="Sign out admin"
                onClick={() => void handleLogout()}
                className="h-9 w-9 rounded-full p-0"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
              </LiquidButton>
            )}
            <LiquidButton
              variant="glass"
              haptic="light"
              aria-label={lang === 'uk' ? 'Закрити' : lang === 'ru' ? 'Закрыть' : 'Close'}
              onClick={onClose}
              className="h-9 w-9 rounded-full p-0"
            >
              <X className="w-4 h-4" />
            </LiquidButton>
          </div>
        </header>

        {!token ? (
          <div className="flex-1 p-5 flex flex-col justify-center gap-4">
            <div className="rounded-3xl bg-[var(--glass-bg-subtle)] border border-[var(--glass-border)] p-5 flex flex-col gap-3">
              <div className="h-11 w-11 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center">
                <Lock className="w-5 h-5 text-[var(--accent-primary)]" />
              </div>
              <h3 className="font-display text-[17px] font-bold text-[var(--ink-primary)]">
                {authStatus?.setupRequired ? t.setupTitle : t.loginTitle}
              </h3>
              <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                {authStatus?.setupRequired
                  ? lang === 'ru'
                    ? 'Задайте одноразовый пароль администратора (минимум 10 символов) — он сохранится в защищённом хэше на сервере.'
                    : 'Set an administrator password once (10+ characters) to initialize protected console access.'
                  : lang === 'ru'
                  ? 'Введите пароль администратора или серверный токен доступа для управления медиа и материалами.'
                  : 'Enter your administrator password or server access token to manage media assets and audits.'}
              </p>

              <form onSubmit={(e) => void handleAuthSubmit(e)} className="flex flex-col gap-2.5">
                <input
                  type="password"
                  autoComplete="off"
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  placeholder={
                    authStatus?.setupRequired
                      ? lang === 'uk'
                        ? 'Мінімум 10 символів…'
                        : lang === 'ru'
                        ? 'Минимум 10 символов…'
                        : 'Min 10 characters…'
                      : lang === 'uk'
                      ? 'Пароль або токен адміністратора…'
                      : lang === 'ru'
                      ? 'Пароль или токен администратора…'
                      : 'Admin password / token…'
                  }
                  className="liquid-input h-11 w-full rounded-2xl px-3.5 text-[14px]"
                />
                {authError && (
                  <p className="text-[12px] text-rose-600 dark:text-rose-300">{authError}</p>
                )}
                <LiquidButton
                  variant="primary"
                  type="submit"
                  haptic="medium"
                  disabled={authBusy || secretInput.length < (authStatus?.setupRequired ? 10 : 1)}
                  className="h-11 rounded-2xl text-[13.5px] font-bold"
                >
                  {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{authStatus?.setupRequired ? t.setupBtn : t.unlockBtn}</span>
                </LiquidButton>
              </form>
            </div>
          </div>
        ) : (
          <>
            {/* Compact KPI Strip */}
            {mediaCounts && (
              <div className="px-4 pt-2.5 grid grid-cols-4 gap-1.5 shrink-0 text-center">
                <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2 border border-[var(--divider-hairline)]">
                  <div className="font-display text-[14px] font-bold tabular-nums text-[var(--ink-primary)]">
                    {mediaCounts.videosReady}/{mediaCounts.videosTotal}
                  </div>
                  <div className="text-[9px] text-[var(--ink-muted)]">{t.kpiVideo}</div>
                </div>
                <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2 border border-[var(--divider-hairline)]">
                  <div className="font-display text-[14px] font-bold tabular-nums text-[var(--ink-primary)]">
                    {mediaCounts.listeningAudioReady}/{mediaCounts.listeningTotal}
                  </div>
                  <div className="text-[9px] text-[var(--ink-muted)]">{t.kpiAudio}</div>
                </div>
                <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2 border border-[var(--divider-hairline)]">
                  <div className="font-display text-[14px] font-bold tabular-nums text-[var(--ink-primary)]">
                    {mediaCounts.ttsCachedFiles}
                  </div>
                  <div className="text-[9px] text-[var(--ink-muted)]">{t.kpiCache}</div>
                </div>
                <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2 border border-[var(--divider-hairline)]">
                  <div className="font-display text-[14px] font-bold tabular-nums text-[var(--ink-primary)]">
                    {Math.round(mediaCounts.storageBytes / 1024)}K
                  </div>
                  <div className="text-[9px] text-[var(--ink-muted)]">{t.kpiDisk}</div>
                </div>
              </div>
            )}

            {/* Tab Strip */}
            <div className="px-4 pt-2 pb-1 shrink-0 overflow-x-auto">
              <div className="flex items-center gap-1 min-w-max">
                {(
                  [
                    ['integrations', 'API', Activity],
                    ['videos', t.tabVideo, Film],
                    ['audio', t.tabAudio, Headphones],
                    ['quality', t.tabQuality, Sparkles],
                    ['storage', t.tabStorage, HardDrive],
                    ['logs', t.tabLogs, Database],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`h-8 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      tab === key
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--glass-bg-subtle)] text-[var(--ink-muted)]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {notice && (
              <div className="mx-4 mt-1 rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--accent-primary)] flex items-center justify-between gap-2 shrink-0">
                <span className="truncate">{notice}</span>
                {busy && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
              {tab === 'integrations' && (
                <>
                  <LiquidButton
                    variant="primary"
                    haptic="medium"
                    disabled={busy}
                    onClick={() => void handleTestIntegrations()}
                    className="h-10 rounded-2xl text-[12.5px] font-bold shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                    <span>{t.testAll}</span>
                  </LiquidButton>

                  {integrations.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 flex flex-col gap-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-[var(--ink-primary)] truncate">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-[var(--ink-secondary)]">{item.provider}</div>
                        </div>
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase shrink-0 ${statusColor(
                            item.status
                          )}`}
                        >
                          {item.status.replace('_', ' ')}
                        </span>
                      </div>
                      {item.usageHint && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300">{item.usageHint}</p>
                      )}
                      {item.lastError && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-snug">
                          {item.lastError}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-[var(--ink-muted)]">
                        <span>
                          {item.requiredEnvVars.length > 0
                            ? `Env: ${item.requiredEnvVars.slice(0, 2).join(', ')}`
                            : 'Local binary'}
                          {item.latencyMs != null ? ` · ${item.latencyMs}ms` : ''}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleTestIntegrations(item.id)}
                          className="text-[var(--accent-primary)] font-bold cursor-pointer"
                        >
                          Test
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {tab === 'videos' &&
                videos.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-[var(--ink-primary)] truncate">
                          {v.cefr} · {v.title[lang]}
                        </div>
                        <div className="text-[10.5px] text-[var(--ink-muted)]">
                          {v.durationSec}s · {v.subtitleUrl ? t.subsYes : t.subsNo}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[9.5px] font-bold uppercase shrink-0 ${statusColor(
                          v.status
                        )}`}
                      >
                        {v.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleBuildFreeVideo(v.id)}
                        className="h-8 px-2.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>{t.buildFree}</span>
                      </button>
                      <label className="h-8 px-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{t.uploadVideo}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          className="hidden"
                          onChange={(e) => {
                            void handleVideoUpload(v.id, e.target.files?.[0] ?? null);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <label className="h-8 px-2.5 rounded-xl border border-[var(--glass-border)] bg-white/60 dark:bg-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                        <span>{t.uploadSubs}</span>
                        <input
                          type="file"
                          accept=".vtt,.srt,text/vtt,text/plain"
                          className="hidden"
                          onChange={(e) => {
                            void handleSubtitleUpload(v.id, e.target.files?.[0] ?? null);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setYtEditingId(ytEditingId === v.id ? null : v.id);
                          setYtUrlDraft('');
                        }}
                        className="h-8 px-2.5 rounded-xl border border-[var(--glass-border)] bg-white/60 dark:bg-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Link2 className="w-3 h-3" />
                        <span>YouTube</span>
                      </button>
                    </div>
                    {ytEditingId === v.id && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="url"
                          value={ytUrlDraft}
                          onChange={(e) => setYtUrlDraft(e.target.value)}
                          placeholder="https://youtube.com/watch?v=..."
                          className="liquid-input h-8 flex-1 rounded-xl px-2.5 text-[11.5px] min-w-0"
                        />
                        <button
                          type="button"
                          disabled={busy || !ytUrlDraft.trim()}
                          onClick={() => void handleLinkYouTube(v.id)}
                          className="h-8 px-3 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          OK
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              {tab === 'audio' &&
                listening.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[var(--ink-primary)] truncate">
                        {l.cefr} · {l.title[lang]}
                      </div>
                      <span
                        className={`inline-block mt-1 rounded-lg border px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${statusColor(
                          l.audioStatus ?? 'audio_pending'
                        )}`}
                      >
                        {l.audioStatus ?? 'audio_pending'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSynthesizeListening(l.id)}
                      className="h-8 px-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-[10.5px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {t.synthAudio}
                    </button>
                  </div>
                ))}

              {tab === 'quality' && (
                <>
                  <div className="grid grid-cols-2 gap-2 shrink-0">
                    <LiquidButton
                      variant="glass"
                      haptic="light"
                      disabled={busy}
                      onClick={() => void handleRunAudit()}
                      className="h-10 rounded-2xl text-[12px] font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t.runAudit}</span>
                    </LiquidButton>
                    <LiquidButton
                      variant="primary"
                      haptic="medium"
                      disabled={busy}
                      onClick={() => void handleBatchGen()}
                      className="h-10 rounded-2xl text-[12px] font-bold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t.batchGen}</span>
                    </LiquidButton>
                  </div>

                  {qualitySummary && (
                    <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12px] text-[var(--ink-secondary)] leading-relaxed tabular-nums">
                      {lang === 'uk' ? 'Усього' : lang === 'ru' ? 'Всего' : 'Total'}: <b>{qualitySummary.totalLessons}</b> ·{' '}
                      {lang === 'uk' ? 'Готово' : lang === 'ru' ? 'Готово' : 'Authored/Gen'}:{' '}
                      <b>{qualitySummary.authoredOrGenerated}</b> ·{' '}
                      {lang === 'uk' ? 'Опубліковано' : lang === 'ru' ? 'Опубликовано' : 'Published'}:{' '}
                      <b>{qualitySummary.published}</b> ·{' '}
                      {lang === 'uk' ? 'Перевірка' : lang === 'ru' ? 'На проверке' : 'Review'}:{' '}
                      <b>{qualitySummary.needsReview}</b> ·{' '}
                      {lang === 'uk' ? 'Дублікати' : lang === 'ru' ? 'Дубликаты' : 'Duplicates'}:{' '}
                      <b>{qualitySummary.duplicatesFound}</b> ·{' '}
                      {lang === 'uk' ? 'Сер. бал' : lang === 'ru' ? 'Ср. балл' : 'Avg score'}:{' '}
                      <b>{qualitySummary.avgQualityScore}</b>
                    </div>
                  )}

                  {qualityReports.map((r) => (
                    <div
                      key={r.lessonId}
                      className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--ink-primary)] truncate">
                          {r.lessonId} ({r.levelCode})
                        </div>
                        {r.issues.length > 0 && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-300 truncate">
                            {r.issues[0]}
                          </div>
                        )}
                      </div>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${statusColor(
                          r.qualityStatus
                        )}`}
                      >
                        {r.score}
                      </span>
                    </div>
                  ))}
                </>
              )}

              {tab === 'storage' && storage && (
                <>
                  <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12px] text-[var(--ink-secondary)] leading-relaxed">
                    {lang === 'uk' ? 'Сховище' : lang === 'ru' ? 'Хранилище' : 'Adapter'}: <b>{storage.activeAdapter}</b> ·{' '}
                    {lang === 'uk' ? 'Файлів' : lang === 'ru' ? 'Файлов' : 'Files'}: <b>{storage.totalFiles}</b> ·{' '}
                    {lang === 'uk' ? 'Розмір' : lang === 'ru' ? 'Размер' : 'Size'}:{' '}
                    <b>{(storage.totalBytes / 1024).toFixed(1)} KB</b> ·{' '}
                    {lang === 'uk' ? 'Сирітських' : lang === 'ru' ? 'Лишних' : 'Orphans'}:{' '}
                    <b>{storage.orphanKeys.length}</b>
                  </div>
                  {storage.assets.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-2.5 flex items-center justify-between gap-2 text-[11.5px]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--ink-primary)] truncate">{a.title}</div>
                        <div className="text-[10px] text-[var(--ink-muted)] truncate">
                          {a.assetType} · {a.mimeType} · {(a.sizeBytes / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteAsset(a.id)}
                        className="h-8 w-8 rounded-full border border-rose-500/30 inline-flex items-center justify-center text-rose-500 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </>
              )}

              {tab === 'logs' && (
                <>
                  {usage && (
                    <div className="rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-3 text-[12px] text-[var(--ink-secondary)] tabular-nums">
                      {lang === 'uk' ? 'Викликів API' : lang === 'ru' ? 'Вызовов API' : 'API Calls'}:{' '}
                      <b>{usage.totalCalls}</b> ·{' '}
                      {lang === 'uk' ? 'Оцінка витрат' : lang === 'ru' ? 'Оценка расхода' : 'Est. Cost'}:{' '}
                      <b>${usage.estimatedCostUsd.toFixed(4)}</b>
                    </div>
                  )}
                  {jobs.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">
                        Recent Jobs ({jobs.length})
                      </span>
                      {jobs.slice(0, 12).map((j) => (
                        <div
                          key={j.id}
                          className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-2.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--ink-primary)]">
                              {j.jobType} · {j.entityId ?? '—'}
                            </span>
                            <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${statusColor(j.status)}`}>
                              {j.status}
                            </span>
                          </div>
                          {j.errorMessage && (
                            <p className="text-rose-600 dark:text-rose-300 mt-0.5 leading-snug">{j.errorMessage}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {logs.length > 0 ? (
                    logs.slice(0, 20).map((lg) => (
                      <div
                        key={lg.id}
                        className="rounded-xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-2.5 text-[11px] flex items-start gap-2"
                      >
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            lg.level === 'error' ? 'text-rose-500' : 'text-amber-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--ink-primary)]">{lg.component}</div>
                          <div className="text-[var(--ink-secondary)] break-words">{lg.message}</div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-[12px] text-[var(--ink-muted)] text-center py-4">
                      No errors recorded.
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
