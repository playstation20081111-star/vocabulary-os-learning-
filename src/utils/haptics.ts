/**
 * Tactile feedback engine combining device haptics (Vibration API)
 * with subtle optional acoustic micro-clicks (Web Audio API) so buttons
 * feel crisp and physical on both mobile phones and desktop browsers.
 */

export type HapticPattern = 'light' | 'medium' | 'selection' | 'success' | 'error';

const VIBRATION_PATTERNS: Record<HapticPattern, number | number[]> = {
  light: 8,
  selection: 6,
  medium: 14,
  success: [10, 32, 14],
  error: [18, 28, 18],
};

let audioCtx: AudioContext | null = null;
let globalHapticsEnabled = true;

export function setHapticsEnabled(enabled: boolean): void {
  globalHapticsEnabled = enabled;
}

export function isHapticsEnabled(): boolean {
  return globalHapticsEnabled;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtxCtor) return null;
  try {
    audioCtx = new AudioCtxCtor();
    return audioCtx;
  } catch {
    return null;
  }
}

function playSubtleTap(pattern: HapticPattern): void {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'closed') return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    const startFreq =
      pattern === 'error' ? 190 : pattern === 'success' ? 520 : pattern === 'medium' ? 320 : 420;
    const endFreq = pattern === 'error' ? 120 : pattern === 'success' ? 760 : 180;
    const duration = pattern === 'success' ? 0.085 : 0.032;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(pattern === 'selection' ? 0.014 : 0.02, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Audio feedback is strictly optional; ignore browser restrictions
  }
}

export function triggerHaptic(pattern: HapticPattern = 'light'): void {
  if (!globalHapticsEnabled || typeof window === 'undefined') return;

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATION_PATTERNS[pattern]);
    }
  } catch {
    // Safe fallback where Vibration API is unsupported (e.g. desktop Safari)
  }

  // Soft desktop micro-click feel using Web Audio when allowed
  playSubtleTap(pattern);
}
