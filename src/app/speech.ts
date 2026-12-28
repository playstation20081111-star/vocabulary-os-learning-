import type { AccentPreference } from '../contracts/models';
import { setIslandMedia } from './dynamic-island-bus';

export function speakEnglish(
  text: string,
  accent: AccentPreference,
  rate = 0.94,
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = Math.max(0.55, Math.min(1.25, rate));

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(accent.slice(0, 2).toLowerCase()));
    if (preferred) {
      utterance.voice = preferred;
    }

    const previewTitle = text.trim().slice(0, 48);
    setIslandMedia({ active: true, title: previewTitle || 'English Audio', mode: 'tts' });

    const finish = () => {
      setIslandMedia(null);
      onEnd?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    setIslandMedia(null);
    return false;
  }
}

export function stopSpeaking(): void {
  setIslandMedia(null);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function startListeningOnce(
  accent: AccentPreference,
  callbacks: {
    onResult: (transcript: string) => void;
    onError: (message: string) => void;
    onEnd?: () => void;
  }
): () => void {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('unsupported');
    return () => {};
  }

  try {
    const rec = new Ctor();
    rec.lang = accent;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript ?? '';
      callbacks.onResult(text);
    };
    rec.onerror = (event) => {
      callbacks.onError(event?.error ?? 'error');
    };
    rec.onend = () => {
      callbacks.onEnd?.();
    };
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  } catch {
    callbacks.onError('failed');
    return () => {};
  }
}
