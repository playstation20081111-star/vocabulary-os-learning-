/**
 * Core contracts aligned with playstation20081111-star/vocabulary-os-learning
 */

export type UiLanguage = 'ru' | 'uk' | 'en';

export type ThemeMode = 'light' | 'dark';

export type AccentPreference = 'en-GB' | 'en-US';

export type AppRoute = 'dashboard' | 'library' | 'study' | 'exams' | 'profile' | 'settings';

export const TOTAL_ECOSYSTEM_LESSONS = 672;

export type AuthMode = 'signin' | 'signup' | 'reset';

export type AuthProviderKind = 'email' | 'google' | 'apple' | 'guest';

export type EntryKind = 'word' | 'phrasal_verb' | 'idiom' | 'sentence' | 'collocation';

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'preposition'
  | 'phrase'
  | 'other';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type CurriculumLevel = 'A0' | CefrLevel;

export type SrsStatus = 'new' | 'learning' | 'review' | 'mastered';

export interface VocabEntry {
  id: string;
  english: string;
  translationRu: string;
  translationUk: string;
  ipa: string;
  kind: EntryKind;
  pos: PartOfSpeech;
  cefr: CefrLevel;
  status: SrsStatus;
  exampleEn: string;
  exampleRu: string;
  exampleUk: string;
  createdAt: string;
  isFavorite?: boolean;
  source?: 'seed' | 'user' | 'import';
}

export interface AuthUserProfile {
  uid: string;
  email: string | null;
  displayName: string;
  provider: AuthProviderKind;
  isGuest: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string;
}

export interface LocalAccountRecord {
  uid: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AppPreferences {
  uiLanguage: UiLanguage;
  theme: ThemeMode;
  accent: AccentPreference;
  dailyGoalReviews: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
}

export interface TodayStatsSnapshot {
  completedReviews: number;
  dueCount: number;
  minutesStudied: number;
  accuracyPercent: number | null;
  streakDays: number;
  completedUnits: number;
  totalUnits: number;
}

export type AuthFieldErrorCode =
  | 'email_required'
  | 'email_invalid'
  | 'password_required'
  | 'password_too_short'
  | 'confirm_required'
  | 'confirm_mismatch'
  | 'name_too_long'
  | 'invalid_credentials'
  | 'email_in_use'
  | 'account_not_found'
  | 'provider_not_connected'
  | 'popup_closed'
  | 'popup_blocked'
  | 'provider_disabled'
  | 'too_many_requests'
  | 'network_error'
  | 'auth_failed';

export type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrengthResult {
  score: PasswordStrengthLevel;
  labelKey: 'empty' | 'weak' | 'fair' | 'good' | 'strong';
}

/* ---------------- Onboarding & Personalized Study Plan ---------------- */

export type AgeGroup = 'u14' | '14_17' | '18_24' | '25_34' | '35_49' | '50p';
export type GenderOption = 'female' | 'male' | 'other' | 'prefer_not_say';
export type LearningGoal =
  | 'exams'
  | 'career'
  | 'travel'
  | 'relocation'
  | 'daily'
  | 'it'
  | 'media'
  | 'study';
export type StudyFocus = 'speaking' | 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'exams';

export interface OnboardingProfile {
  currentLevel: CurriculumLevel;
  targetLevel: CefrLevel;
  goals: LearningGoal[];
  focuses: StudyFocus[];
  ageGroup: AgeGroup;
  gender: GenderOption;
  dailyMinutes: number;
  completedAt: string;
}

export interface StudyPlanBreakdown {
  vocabMinutes: number;
  grammarMinutes: number;
  practiceMinutes: number;
  examMinutes: number;
}

export interface StudyPlan {
  startLevel: CurriculumLevel;
  targetLevel: CefrLevel;
  dailyMinutes: number;
  dailyWordTarget: number;
  estimatedWeeks: number;
  trackKey: 'exam_prep' | 'career_it' | 'travel_daily' | 'academic' | 'balanced';
  breakdown: StudyPlanBreakdown;
  recommendedUnitIds: string[];
}

export interface DailyActivityEntry {
  reviews: number;
  minutes: number;
  correct: number;
  total: number;
}

export interface UserProfileState {
  avatarDataUrl: string | null;
  bio: string;
  onboarding: OnboardingProfile | null;
  studyPlan: StudyPlan | null;
  onboardingDismissed: boolean;
}

/* ---------------- Curriculum (A0 → C2) ---------------- */

export interface LocalizedText {
  ru: string;
  uk: string;
  en: string;
}

export type UnitArchetype = 'grammar' | 'listening' | 'reading' | 'speaking';

export interface GrammarContrastPair {
  wrong: string;
  right: string;
  note: LocalizedText;
}

export interface LessonChoiceQuestion {
  id: string;
  prompt: LocalizedText;
  context?: string;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface LessonClozeItem {
  id: string;
  before: string;
  after: string;
  answer: string;
  options: string[];
  translation: LocalizedText;
  explanation: LocalizedText;
}

export interface LessonErrorFixItem {
  id: string;
  brokenSentence: string;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface LessonRegisterUpgradeItem {
  id: string;
  plainSentence: string;
  goalLabel: LocalizedText;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface LessonReadingBlock {
  title: LocalizedText;
  passageEn: string;
  question: LessonChoiceQuestion;
}

export interface UnitPedagogyPack {
  contrasts?: GrammarContrastPair[];
  grammarChecks: LessonChoiceQuestion[];
  clozeItems: LessonClozeItem[];
  errorFixes?: LessonErrorFixItem[];
  registerUpgrades?: LessonRegisterUpgradeItem[];
  reading?: LessonReadingBlock;
  speakingTarget: string;
  speakingPrompt?: LocalizedText;
  writingPrompt?: LocalizedText;
  writingAnswer: string;
  buildSentence?: string;
}

export interface UnitMasteryRecord {
  attempts: number;
  bestAccuracy: number;
  mastered: boolean;
  lastPracticedAt: string;
}

export interface CurriculumUnit {
  id: string;
  level: CurriculumLevel;
  order: number;
  archetype?: UnitArchetype;
  title: LocalizedText;
  summary: LocalizedText;
  grammarTitle: LocalizedText;
  grammarRule: LocalizedText;
  grammarExamples: string[];
  estimatedMinutes: number;
  vocabIds: string[];
  focusTags: StudyFocus[];
}

/* ---------------- Exams (NMT / ZNO / International) ---------------- */

export type ExamCategory = 'nmt' | 'zno' | 'international';
export type ExamMode = 'practice' | 'exam';

export interface ExamVisualCard {
  kind: 'poster' | 'notice' | 'schedule' | 'sign' | 'ticket';
  badge: string;
  title: string;
  lines: string[];
  footer?: string;
}

export interface ExamQuestion {
  id: string;
  part: 'reading' | 'use_of_english' | 'vocabulary' | 'grammar';
  taskGroup?: 1 | 2 | 3 | 4 | 5 | 6;
  prompt: LocalizedText;
  passage?: string;
  visual?: ExamVisualCard;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface ExamVariant {
  id: string;
  category: ExamCategory;
  year?: number;
  title: LocalizedText;
  subtitle: LocalizedText;
  level: CefrLevel;
  durationMinutes: number;
  officialTaskCount: number;
  officialNote: LocalizedText;
  sourceUrl?: string;
  questions: ExamQuestion[];
}

export interface ExamAttemptRecord {
  id: string;
  examId: string;
  category: ExamCategory;
  mode: ExamMode;
  correctCount: number;
  totalCount: number;
  percent: number;
  scaledScoreLabel: string;
  durationSeconds: number;
  completedAt: string;
}

/* ---------------- Interactive Stories (EWA / Duolingo Stories) ---------------- */

export interface StoryGlossaryWord {
  word: string;
  ru: string;
  uk: string;
}

export interface StoryDialogueLine {
  speaker: string;
  role: 'a' | 'b';
  textEn: string;
  textRu: string;
  textUk: string;
}

export interface StoryQuestion {
  prompt: LocalizedText;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface InteractiveStory {
  id: string;
  level: CefrLevel;
  sceneBadge: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  estimatedMinutes: number;
  accentGradient: string;
  glossary: StoryGlossaryWord[];
  lines: StoryDialogueLine[];
  questions: StoryQuestion[];
}
