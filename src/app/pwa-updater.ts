import { registerSW } from 'virtual:pwa-register';
import { emitIslandPulse } from './dynamic-island-bus';

export interface AppUpdateState {
  currentBuildId: string;
  latestBuildId: string | null;
  updateAvailable: boolean;
  checking: boolean;
  updating: boolean;
  autoUpdateEnabled: boolean;
  lastCheckedAt: string | null;
  checkStatus: 'idle' | 'up_to_date' | 'available' | 'error';
}

const AUTO_UPDATE_STORAGE_KEY = 'aura_english_auto_update_v1';

function loadAutoUpdatePref(): boolean {
  try {
    const raw = window.localStorage.getItem(AUTO_UPDATE_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

const CURRENT_BUILD_ID =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev-live';

let state: AppUpdateState = {
  currentBuildId: CURRENT_BUILD_ID,
  latestBuildId: null,
  updateAvailable: false,
  checking: false,
  updating: false,
  autoUpdateEnabled: loadAutoUpdatePref(),
  lastCheckedAt: null,
  checkStatus: 'idle',
};

let swRegistration: ServiceWorkerRegistration | undefined;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let initialized = false;
let autoApplyTriggered = false;
const appBootTimestamp = Date.now();
const listeners = new Set<(next: AppUpdateState) => void>();

function notify() {
  const snapshot = { ...state };
  listeners.forEach((fn) => fn(snapshot));
}

function patchState(partial: Partial<AppUpdateState>) {
  state = { ...state, ...partial };
  notify();
}

export function getUpdateState(): AppUpdateState {
  return { ...state };
}

export function subscribeUpdateState(listener: (next: AppUpdateState) => void): () => void {
  listeners.add(listener);
  listener({ ...state });
  return () => {
    listeners.delete(listener);
  };
}

export function setAutoUpdateEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUTO_UPDATE_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore restricted storage
  }
  patchState({ autoUpdateEnabled: enabled });
}

export async function applyAppUpdate(): Promise<void> {
  if (state.updating) return;
  patchState({ updating: true });

  try {
    // Ask waiting Service Worker to skipWaiting & reload if present
    if (swRegistration?.waiting) {
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    if (updateSWFn) {
      await updateSWFn(true);
    }
  } catch {
    // Continue with hard cache flush below
  }

  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((k) => !k.includes('fonts-cache'))
          .map((k) => window.caches.delete(k))
      );
    }
    if (swRegistration) {
      await swRegistration.update().catch(() => undefined);
    }
  } catch {
    // Ignore cache API restrictions
  }

  window.location.reload();
}

async function maybeAutoApply(): Promise<void> {
  if (!state.autoUpdateEnabled || autoApplyTriggered) return;
  // Auto-apply smoothly if discovered shortly after app open or on return from background
  const elapsedMs = Date.now() - appBootTimestamp;
  if (elapsedMs < 6000 || document.visibilityState === 'visible') {
    autoApplyTriggered = true;
    emitIslandPulse({
      kind: 'lesson',
      title: 'Обновление версии…',
      badge: 'PWA',
      accent: 'sky',
      durationMs: 2500,
    });
    window.setTimeout(() => {
      void applyAppUpdate();
    }, 650);
  }
}

export async function checkForAppUpdates(options?: { allowAutoApply?: boolean }): Promise<boolean> {
  if (state.checking) return state.updateAvailable;
  patchState({ checking: true });

  let foundUpdate = Boolean(swRegistration?.waiting);

  try {
    if (swRegistration) {
      await swRegistration.update().catch(() => undefined);
      if (swRegistration.waiting) {
        foundUpdate = true;
      }
    }

    const res = await fetch(`/api/app-version?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (res.ok) {
      const data = (await res.json()) as { buildId?: string };
      const remoteId = typeof data.buildId === 'string' ? data.buildId.trim() : null;
      if (
        remoteId &&
        remoteId !== 'dev-live' &&
        CURRENT_BUILD_ID !== 'dev-live' &&
        remoteId !== CURRENT_BUILD_ID
      ) {
        foundUpdate = true;
      }
      patchState({
        latestBuildId: remoteId,
        updateAvailable: foundUpdate,
        checking: false,
        lastCheckedAt: new Date().toISOString(),
        checkStatus: foundUpdate ? 'available' : 'up_to_date',
      });
    } else {
      patchState({
        updateAvailable: foundUpdate,
        checking: false,
        lastCheckedAt: new Date().toISOString(),
        checkStatus: foundUpdate ? 'available' : 'up_to_date',
      });
    }
  } catch {
    patchState({
      updateAvailable: foundUpdate,
      checking: false,
      lastCheckedAt: new Date().toISOString(),
      checkStatus: foundUpdate ? 'available' : 'error',
    });
  }

  if (foundUpdate) {
    emitIslandPulse({
      kind: 'update',
      title: 'Доступно обновление',
      badge: 'NEW',
      accent: 'sky',
      durationMs: 5000,
    });
    if (options?.allowAutoApply) {
      await maybeAutoApply();
    }
  }

  return foundUpdate;
}

export function initAppUpdater(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  try {
    updateSWFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        patchState({
          updateAvailable: true,
          checkStatus: 'available',
          lastCheckedAt: new Date().toISOString(),
        });
        emitIslandPulse({
          kind: 'lesson',
          title: 'Доступно обновление',
          badge: 'Обновить',
          accent: 'sky',
          durationMs: 6000,
        });
      },
      onRegisteredSW(_swUrl, reg) {
        swRegistration = reg;
        if (reg) {
          void checkForAppUpdates({ allowAutoApply: false });
          window.setInterval(() => {
            void checkForAppUpdates({ allowAutoApply: false });
          }, 15 * 60 * 1000);
        }
      },
      onRegisterError(err) {
        console.warn('Service worker registration skipped:', err);
      },
    });
  } catch {
    // Fallback if SW registration is disabled
  }

  // Re-check automatically whenever user switches back to the standalone PWA on iPhone
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdates({ allowAutoApply: true });
    }
  });
}
