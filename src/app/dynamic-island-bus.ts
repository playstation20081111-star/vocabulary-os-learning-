export type IslandPulseKind =
  | 'streak'
  | 'xp'
  | 'word'
  | 'goal'
  | 'audio'
  | 'lesson'
  | 'exam'
  | 'theme'
  | 'update';

export type IslandAccent = 'amber' | 'emerald' | 'sky' | 'indigo' | 'rose';

export interface IslandPulsePayload {
  id: string;
  kind: IslandPulseKind;
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: IslandAccent;
  durationMs?: number;
}

export interface IslandMediaPayload {
  active: boolean;
  title: string;
  mode: 'tts' | 'listening' | 'video';
}

export interface IslandSessionPayload {
  active: boolean;
  kind: 'lesson' | 'exam';
  title: string;
  current: number;
  total: number;
}

export interface IslandState {
  pulse: IslandPulsePayload | null;
  media: IslandMediaPayload | null;
  session: IslandSessionPayload | null;
}

type Listener = (state: IslandState) => void;

let currentState: IslandState = {
  pulse: null,
  media: null,
  session: null,
};

const listeners = new Set<Listener>();
let pulseTimer: ReturnType<typeof setTimeout> | null = null;

function notifyListeners() {
  for (const listener of listeners) {
    listener(currentState);
  }
}

export function getIslandState(): IslandState {
  return currentState;
}

export function subscribeIsland(listener: Listener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function emitIslandPulse(input: Omit<IslandPulsePayload, 'id'>): void {
  if (pulseTimer) {
    clearTimeout(pulseTimer);
    pulseTimer = null;
  }
  const id = `pulse_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const durationMs = Math.max(1800, Math.min(6000, input.durationMs ?? 3400));
  currentState = {
    ...currentState,
    pulse: {
      ...input,
      id,
      durationMs,
    },
  };
  notifyListeners();
  pulseTimer = setTimeout(() => {
    if (currentState.pulse?.id === id) {
      currentState = { ...currentState, pulse: null };
      notifyListeners();
    }
  }, durationMs);
}

export function dismissIslandPulse(): void {
  if (pulseTimer) {
    clearTimeout(pulseTimer);
    pulseTimer = null;
  }
  if (currentState.pulse) {
    currentState = { ...currentState, pulse: null };
    notifyListeners();
  }
}

export function setIslandMedia(media: IslandMediaPayload | null): void {
  currentState = {
    ...currentState,
    media: media && media.active ? media : null,
  };
  notifyListeners();
}

export function setIslandSession(session: IslandSessionPayload | null): void {
  currentState = {
    ...currentState,
    session: session && session.active ? session : null,
  };
  notifyListeners();
}
