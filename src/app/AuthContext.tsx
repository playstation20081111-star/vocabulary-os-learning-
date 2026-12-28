import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import type {
  AccentPreference,
  AppPreferences,
  AuthFieldErrorCode,
  AuthProviderKind,
  AuthUserProfile,
  ThemeMode,
  UiLanguage,
} from '../contracts/models';
import { deriveDisplayNameFromEmail, normalizeEmail } from '../utils/auth-validation';
import { clampDailyGoal } from '../utils/dashboard-stats';
import { setHapticsEnabled } from '../utils/haptics';
import {
  auth,
  createAppleProvider,
  createGoogleProvider,
  ensureAndSyncCloudUser,
  resolveProviderKind,
  updateCloudUserPrefsAndName,
} from './firebase';

const STORAGE_KEYS = {
  prefs: 'aura_english_prefs_v1',
  session: 'aura_english_session_v1',
  guestFlag: 'aura_english_guest_mode_v1',
} as const;

const DEFAULT_PREFS: AppPreferences = {
  uiLanguage: 'ru',
  theme: 'light',
  accent: 'en-GB',
  dailyGoalReviews: 20,
  hapticsEnabled: true,
  soundEnabled: true,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

function mapFirebaseAuthError(error: unknown): AuthFieldErrorCode {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: string }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'email_invalid';
    case 'auth/user-not-found':
      return 'account_not_found';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'invalid_credentials';
    case 'auth/email-already-in-use':
      return 'email_in_use';
    case 'auth/weak-password':
      return 'password_too_short';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'popup_closed';
    case 'auth/popup-blocked':
      return 'popup_blocked';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'provider_disabled';
    case 'auth/too-many-requests':
      return 'too_many_requests';
    case 'auth/network-request-failed':
      return 'network_error';
    default:
      return 'auth_failed';
  }
}

function buildProfileFromFirebaseUser(
  fbUser: FirebaseUser,
  overrideName?: string
): AuthUserProfile {
  const now = new Date().toISOString();
  const displayName = (
    overrideName ||
    fbUser.displayName ||
    (fbUser.email ? deriveDisplayNameFromEmail(fbUser.email) : '') ||
    'Student'
  )
    .trim()
    .slice(0, 80);

  return {
    uid: fbUser.uid,
    email: fbUser.email ?? null,
    displayName,
    provider: resolveProviderKind(fbUser),
    isGuest: false,
    emailVerified: Boolean(fbUser.emailVerified),
    createdAt: fbUser.metadata.creationTime ?? now,
    lastSignInAt: fbUser.metadata.lastSignInTime ?? now,
  };
}

interface AuthResult {
  ok: boolean;
  errorCode?: AuthFieldErrorCode;
}

interface AuthContextValue {
  user: AuthUserProfile | null;
  authReady: boolean;
  preferences: AppPreferences;
  justRegistered: boolean;
  clearJustRegistered: () => void;
  updateDisplayName: (name: string) => void;
  setLanguage: (language: UiLanguage) => void;
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: AccentPreference) => void;
  setDailyGoalReviews: (goal: number) => void;
  toggleTheme: () => void;
  toggleHaptics: () => void;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  continueAsGuest: () => AuthUserProfile;
  signInWithProvider: (
    provider: Exclude<AuthProviderKind, 'email' | 'guest'>
  ) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<AppPreferences>(() => {
    const stored = readStorage<Partial<AppPreferences>>(STORAGE_KEYS.prefs, DEFAULT_PREFS);
    return {
      uiLanguage:
        stored.uiLanguage === 'ru' || stored.uiLanguage === 'uk' || stored.uiLanguage === 'en'
          ? stored.uiLanguage
          : DEFAULT_PREFS.uiLanguage,
      theme: stored.theme === 'dark' ? 'dark' : 'light',
      accent: stored.accent === 'en-US' ? 'en-US' : 'en-GB',
      dailyGoalReviews: clampDailyGoal(stored.dailyGoalReviews ?? DEFAULT_PREFS.dailyGoalReviews),
      hapticsEnabled: stored.hapticsEnabled !== false,
      soundEnabled: stored.soundEnabled !== false,
    };
  });

  const [user, setUser] = useState<AuthUserProfile | null>(() => {
    return readStorage<AuthUserProfile | null>(STORAGE_KEYS.session, null);
  });
  const [authReady, setAuthReady] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);

  const prefsRef = useRef(preferences);
  prefsRef.current = preferences;
  const userSyncHydratedRef = useRef(false);

  // Subscribe to Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        writeStorage(STORAGE_KEYS.guestFlag, false);
        const baseProfile = buildProfileFromFirebaseUser(fbUser);
        setUser(baseProfile);
        setAuthReady(true);

        try {
          const synced = await ensureAndSyncCloudUser(fbUser, prefsRef.current);
          if (synced) {
            userSyncHydratedRef.current = false;
            setUser((prev) =>
              prev && prev.uid === fbUser.uid
                ? { ...prev, displayName: synced.displayName, email: synced.email }
                : baseProfile
            );
            setPreferences(synced.preferences);
            window.setTimeout(() => {
              userSyncHydratedRef.current = true;
            }, 50);
          }
        } catch (err) {
          console.error('Failed to sync cloud user profile:', err);
          userSyncHydratedRef.current = true;
        }
      } else {
        userSyncHydratedRef.current = false;
        const isGuestActive = readStorage<boolean>(STORAGE_KEYS.guestFlag, false);
        if (isGuestActive) {
          setUser((prev) =>
            prev?.isGuest
              ? prev
              : {
                  uid: 'guest_local',
                  email: null,
                  displayName: 'Guest',
                  provider: 'guest',
                  isGuest: true,
                  emailVerified: false,
                  createdAt: new Date().toISOString(),
                  lastSignInAt: new Date().toISOString(),
                }
          );
        } else {
          setUser(null);
        }
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Sync theme, language, document title, and haptics side effects with DOM
  useEffect(() => {
    const root = document.documentElement;
    root.lang = preferences.uiLanguage;
    root.dataset.theme = preferences.theme;
    root.classList.toggle('dark', preferences.theme === 'dark');

    document.title =
      preferences.uiLanguage === 'uk'
        ? 'AURA ENGLISH — Словник, курси та іспити'
        : preferences.uiLanguage === 'en'
        ? 'AURA ENGLISH — Vocabulary, Courses & Exams'
        : 'AURA ENGLISH — Словарь, курсы и экзамены';

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', preferences.theme === 'dark' ? '#0b111b' : '#dbe6f2');
    }

    setHapticsEnabled(preferences.hapticsEnabled);
    writeStorage(STORAGE_KEYS.prefs, preferences);
  }, [preferences]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.session, user);
  }, [user]);

  // Debounced sync of user preferences & displayName to Firestore
  useEffect(() => {
    if (!user || user.isGuest || !userSyncHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      void updateCloudUserPrefsAndName(user.uid, user.displayName, preferences).catch((err) => {
        console.error('Cloud preference update skipped:', err);
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [preferences, user]);

  const setLanguage = useCallback((uiLanguage: UiLanguage) => {
    setPreferences((prev) => ({ ...prev, uiLanguage }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const setAccent = useCallback((accent: AccentPreference) => {
    setPreferences((prev) => ({ ...prev, accent }));
  }, []);

  const setDailyGoalReviews = useCallback((goal: number) => {
    setPreferences((prev) => ({ ...prev, dailyGoalReviews: clampDailyGoal(goal) }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const toggleHaptics = useCallback(() => {
    setPreferences((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }));
  }, []);

  const signUpWithEmail = useCallback(
    async (rawEmail: string, password: string, rawName: string): Promise<AuthResult> => {
      const email = normalizeEmail(rawEmail);
      const displayName = rawName.trim().slice(0, 80) || deriveDisplayNameFromEmail(email);

      try {
        writeStorage(STORAGE_KEYS.guestFlag, false);
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await firebaseUpdateProfile(cred.user, { displayName }).catch(() => undefined);
        await sendEmailVerification(cred.user).catch(() => undefined);
        await ensureAndSyncCloudUser(cred.user, prefsRef.current, displayName).catch(() => null);

        setUser(buildProfileFromFirebaseUser(cred.user, displayName));
        setJustRegistered(true);
        userSyncHydratedRef.current = true;
        return { ok: true };
      } catch (error) {
        return { ok: false, errorCode: mapFirebaseAuthError(error) };
      }
    },
    []
  );

  const signInWithEmail = useCallback(
    async (rawEmail: string, password: string): Promise<AuthResult> => {
      const email = normalizeEmail(rawEmail);
      try {
        writeStorage(STORAGE_KEYS.guestFlag, false);
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const synced = await ensureAndSyncCloudUser(cred.user, prefsRef.current).catch(() => null);
        setUser(buildProfileFromFirebaseUser(cred.user, synced?.displayName));
        if (synced?.preferences) {
          setPreferences(synced.preferences);
        }
        userSyncHydratedRef.current = true;
        return { ok: true };
      } catch (error) {
        return { ok: false, errorCode: mapFirebaseAuthError(error) };
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (rawEmail: string): Promise<AuthResult> => {
    const email = normalizeEmail(rawEmail);
    try {
      await sendPasswordResetEmail(auth, email);
      return { ok: true };
    } catch (error) {
      return { ok: false, errorCode: mapFirebaseAuthError(error) };
    }
  }, []);

  const continueAsGuest = useCallback((): AuthUserProfile => {
    const now = new Date().toISOString();
    writeStorage(STORAGE_KEYS.guestFlag, true);
    const guestProfile: AuthUserProfile = {
      uid: 'guest_local',
      email: null,
      displayName: 'Guest',
      provider: 'guest',
      isGuest: true,
      emailVerified: false,
      createdAt: now,
      lastSignInAt: now,
    };
    setUser(guestProfile);
    return guestProfile;
  }, []);

  const signInWithProvider = useCallback(
    async (providerKind: Exclude<AuthProviderKind, 'email' | 'guest'>): Promise<AuthResult> => {
      try {
        writeStorage(STORAGE_KEYS.guestFlag, false);
        const provider =
          providerKind === 'google' ? createGoogleProvider() : createAppleProvider();
        const cred = await signInWithPopup(auth, provider);
        const synced = await ensureAndSyncCloudUser(cred.user, prefsRef.current).catch(() => null);
        setUser(buildProfileFromFirebaseUser(cred.user, synced?.displayName));
        if (synced?.preferences) {
          setPreferences(synced.preferences);
        }
        userSyncHydratedRef.current = true;
        return { ok: true };
      } catch (error) {
        return { ok: false, errorCode: mapFirebaseAuthError(error) };
      }
    },
    []
  );

  const clearJustRegistered = useCallback(() => {
    setJustRegistered(false);
  }, []);

  const updateDisplayName = useCallback((rawName: string) => {
    const clean = rawName.trim().slice(0, 80);
    if (!clean) return;
    setUser((prev) => {
      if (!prev) return prev;
      return { ...prev, displayName: clean };
    });
    if (auth.currentUser) {
      void firebaseUpdateProfile(auth.currentUser, { displayName: clean }).catch(() => undefined);
    }
  }, []);

  const signOut = useCallback(async () => {
    setJustRegistered(false);
    userSyncHydratedRef.current = false;
    writeStorage(STORAGE_KEYS.guestFlag, false);
    if (auth.currentUser) {
      await firebaseSignOut(auth).catch(() => undefined);
    }
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      preferences,
      justRegistered,
      clearJustRegistered,
      updateDisplayName,
      setLanguage,
      setTheme,
      setAccent,
      setDailyGoalReviews,
      toggleTheme,
      toggleHaptics,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      continueAsGuest,
      signInWithProvider,
      signOut,
    }),
    [
      user,
      authReady,
      preferences,
      justRegistered,
      clearJustRegistered,
      updateDisplayName,
      setLanguage,
      setTheme,
      setAccent,
      setDailyGoalReviews,
      toggleTheme,
      toggleHaptics,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      continueAsGuest,
      signInWithProvider,
      signOut,
    ]
  );

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
