import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AppPreferences,
  AuthProviderKind,
  CefrLevel,
  DailyActivityEntry,
  EntryKind,
  ExamAttemptRecord,
  PartOfSpeech,
  SrsStatus,
  UnitMasteryRecord,
  UserProfileState,
  VocabEntry,
} from '../contracts/models';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const firebaseApp: FirebaseApp = initializeApp(firebaseConfig);
export const auth: Auth = getAuth(firebaseApp);
export const db: Firestore = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export function createAppleProvider(): OAuthProvider {
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  return provider;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function resolveProviderKind(fbUser: FirebaseUser): Exclude<AuthProviderKind, 'guest'> {
  const providerId = fbUser.providerData?.[0]?.providerId ?? '';
  if (providerId.includes('google')) return 'google';
  if (providerId.includes('apple')) return 'apple';
  return 'email';
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export interface CloudUserDoc {
  uid: string;
  email: string | null;
  displayName: string;
  provider: Exclude<AuthProviderKind, 'guest'>;
  preferences: AppPreferences;
}

export async function ensureAndSyncCloudUser(
  fbUser: FirebaseUser,
  preferences: AppPreferences,
  overrideDisplayName?: string
): Promise<CloudUserDoc | null> {
  const uid = fbUser.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const provider = resolveProviderKind(fbUser);
  const safeName = (
    overrideDisplayName ||
    fbUser.displayName ||
    fbUser.email?.split('@')[0] ||
    'Student'
  )
    .trim()
    .slice(0, 80);

  if (!existingSnap.exists()) {
    try {
      await setDoc(ref, {
        uid,
        email: fbUser.email ?? null,
        displayName: safeName,
        provider,
        uiLanguage: preferences.uiLanguage,
        theme: preferences.theme,
        accent: preferences.accent,
        dailyGoalReviews: Math.max(5, Math.min(200, Math.round(preferences.dailyGoalReviews))),
        hapticsEnabled: preferences.hapticsEnabled,
        soundEnabled: preferences.soundEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return {
      uid,
      email: fbUser.email ?? null,
      displayName: safeName,
      provider,
      preferences,
    };
  }

  const data = existingSnap.data();
  const mergedPrefs: AppPreferences = {
    uiLanguage:
      data.uiLanguage === 'ru' || data.uiLanguage === 'uk' || data.uiLanguage === 'en'
        ? data.uiLanguage
        : preferences.uiLanguage,
    theme: data.theme === 'dark' ? 'dark' : data.theme === 'light' ? 'light' : preferences.theme,
    accent:
      data.accent === 'en-US' ? 'en-US' : data.accent === 'en-GB' ? 'en-GB' : preferences.accent,
    dailyGoalReviews:
      typeof data.dailyGoalReviews === 'number' &&
      data.dailyGoalReviews >= 5 &&
      data.dailyGoalReviews <= 200
        ? data.dailyGoalReviews
        : preferences.dailyGoalReviews,
    hapticsEnabled:
      typeof data.hapticsEnabled === 'boolean' ? data.hapticsEnabled : preferences.hapticsEnabled,
    soundEnabled:
      typeof data.soundEnabled === 'boolean' ? data.soundEnabled : preferences.soundEnabled,
  };

  return {
    uid,
    email: typeof data.email === 'string' ? data.email : fbUser.email ?? null,
    displayName:
      typeof data.displayName === 'string' && data.displayName.trim()
        ? data.displayName
        : safeName,
    provider,
    preferences: mergedPrefs,
  };
}

export async function updateCloudUserPrefsAndName(
  uid: string,
  displayName: string,
  preferences: AppPreferences
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const prev = snap.data();
    await setDoc(ref, {
      uid,
      email: prev.email ?? auth.currentUser.email ?? null,
      displayName: displayName.trim().slice(0, 80) || prev.displayName || 'Student',
      provider: prev.provider || resolveProviderKind(auth.currentUser),
      uiLanguage: preferences.uiLanguage,
      theme: preferences.theme,
      accent: preferences.accent,
      dailyGoalReviews: Math.max(5, Math.min(200, Math.round(preferences.dailyGoalReviews))),
      hapticsEnabled: preferences.hapticsEnabled,
      soundEnabled: preferences.soundEnabled,
      createdAt: prev.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export interface CloudProgressPayload {
  profile: UserProfileState;
  completedUnitIds: string[];
  completedStoryIds: string[];
  unitMastery: Record<string, UnitMasteryRecord>;
  xp: number;
  dailyActivity: Record<string, DailyActivityEntry>;
  examAttempts: ExamAttemptRecord[];
}

export async function loadCloudProgress(uid: string): Promise<CloudProgressPayload | null> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return null;
  const progressPath = `users/${uid}/progress/state`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'progress', 'state'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      profile: (d.profile as UserProfileState) ?? {
        avatarDataUrl: null,
        bio: '',
        onboarding: null,
        studyPlan: null,
        onboardingDismissed: false,
      },
      completedUnitIds: Array.isArray(d.completedUnitIds) ? d.completedUnitIds : [],
      completedStoryIds: Array.isArray(d.completedStoryIds) ? d.completedStoryIds : [],
      unitMastery:
        d.unitMastery && typeof d.unitMastery === 'object'
          ? (d.unitMastery as Record<string, UnitMasteryRecord>)
          : {},
      xp: typeof d.xp === 'number' ? d.xp : 0,
      dailyActivity:
        d.dailyActivity && typeof d.dailyActivity === 'object'
          ? (d.dailyActivity as Record<string, DailyActivityEntry>)
          : {},
      examAttempts: Array.isArray(d.examAttempts) ? (d.examAttempts as ExamAttemptRecord[]) : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, progressPath);
  }
}

export async function saveCloudProgress(uid: string, payload: CloudProgressPayload): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const progressPath = `users/${uid}/progress/state`;
  // Avoid exceeding Firestore 1MB doc limit if avatarDataUrl is large
  const safeAvatar =
    payload.profile.avatarDataUrl && payload.profile.avatarDataUrl.length <= 180000
      ? payload.profile.avatarDataUrl
      : null;

  try {
    await setDoc(doc(db, 'users', uid, 'progress', 'state'), {
      ownerId: uid,
      xp: Math.max(0, Math.min(10000000, Math.round(payload.xp))),
      completedUnitIds: payload.completedUnitIds.slice(0, 500),
      completedStoryIds: payload.completedStoryIds.slice(0, 500),
      unitMastery: payload.unitMastery ?? {},
      dailyActivity: payload.dailyActivity ?? {},
      examAttempts: payload.examAttempts.slice(0, 100),
      profile: {
        ...payload.profile,
        avatarDataUrl: safeAvatar,
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, progressPath);
  }
}

function toCloudVocabPayload(uid: string, entry: VocabEntry) {
  const safeId = sanitizeDocId(entry.id);
  const validKinds: EntryKind[] = ['word', 'phrasal_verb', 'idiom', 'sentence', 'collocation'];
  const validPos: PartOfSpeech[] = [
    'noun',
    'verb',
    'adjective',
    'adverb',
    'preposition',
    'phrase',
    'other',
  ];
  const validCefr: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const validStatuses: SrsStatus[] = ['new', 'learning', 'review', 'mastered'];

  return {
    safeId,
    data: {
      id: safeId,
      ownerId: uid,
      english: entry.english.trim().slice(0, 240),
      translationRu: (entry.translationRu ?? '').trim().slice(0, 400),
      translationUk: (entry.translationUk ?? '').trim().slice(0, 400),
      ipa: (entry.ipa ?? '').trim().slice(0, 120),
      kind: validKinds.includes(entry.kind) ? entry.kind : 'word',
      pos: validPos.includes(entry.pos) ? entry.pos : 'other',
      cefr: validCefr.includes(entry.cefr) ? entry.cefr : 'B1',
      status: validStatuses.includes(entry.status) ? entry.status : 'new',
      exampleEn: (entry.exampleEn ?? '').trim().slice(0, 500),
      exampleRu: (entry.exampleRu ?? '').trim().slice(0, 500),
      exampleUk: (entry.exampleUk ?? '').trim().slice(0, 500),
      isFavorite: Boolean(entry.isFavorite),
      source: entry.source === 'user' || entry.source === 'import' ? entry.source : 'seed',
      createdAt: (entry.createdAt || new Date().toISOString()).slice(0, 64),
      updatedAt: serverTimestamp(),
    },
  };
}

export async function loadCloudVocabEntries(uid: string): Promise<VocabEntry[]> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
  const vocabPath = `users/${uid}/vocab`;
  try {
    const q = query(
      collection(db, 'users', uid, 'vocab'),
      where('ownerId', '==', uid),
      limit(1500)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        english: String(data.english ?? ''),
        translationRu: String(data.translationRu ?? ''),
        translationUk: String(data.translationUk ?? ''),
        ipa: String(data.ipa ?? ''),
        kind: (data.kind as EntryKind) ?? 'word',
        pos: (data.pos as PartOfSpeech) ?? 'other',
        cefr: (data.cefr as CefrLevel) ?? 'B1',
        status: (data.status as SrsStatus) ?? 'new',
        exampleEn: String(data.exampleEn ?? ''),
        exampleRu: String(data.exampleRu ?? ''),
        exampleUk: String(data.exampleUk ?? ''),
        createdAt: String(data.createdAt ?? new Date().toISOString()),
        isFavorite: Boolean(data.isFavorite),
        source:
          data.source === 'user' || data.source === 'import' ? data.source : 'seed',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, vocabPath);
  }
}

export async function upsertCloudVocabEntry(uid: string, entry: VocabEntry): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const { safeId, data } = toCloudVocabPayload(uid, entry);
  const path = `users/${uid}/vocab/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'vocab', safeId), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchUpsertCloudVocabEntries(
  uid: string,
  entries: VocabEntry[]
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || entries.length === 0) return;
  const vocabPath = `users/${uid}/vocab`;
  try {
    const CHUNK = 400;
    for (let i = 0; i < entries.length; i += CHUNK) {
      const batch = writeBatch(db);
      const slice = entries.slice(i, i + CHUNK);
      for (const entry of slice) {
        const { safeId, data } = toCloudVocabPayload(uid, entry);
        batch.set(doc(db, 'users', uid, 'vocab', safeId), data);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, vocabPath);
  }
}

export async function deleteCloudVocabEntry(uid: string, entryId: string): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const safeId = sanitizeDocId(entryId);
  const path = `users/${uid}/vocab/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vocab', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
