import type {
  CefrLevel,
  CurriculumLevel,
  EntryKind,
  GrammarContrastPair,
  LessonChoiceQuestion,
  LessonClozeItem,
  LessonErrorFixItem,
  LocalizedText,
  PartOfSpeech,
  UnitPedagogyPack,
} from './models.ts';

export type LexiconCategory =
  | 'phrasal_verbs'
  | 'collocations'
  | 'idioms'
  | 'slang'
  | 'expressions'
  | 'academic'
  | 'business'
  | 'everyday'
  | 'irregular_verbs'
  | 'confusing_words'
  | 'synonyms';

export type GrammarCategory =
  | 'tenses'
  | 'structure'
  | 'modals'
  | 'conditionals'
  | 'voice'
  | 'verbs'
  | 'syntax'
  | 'style'
  | 'errors';

export type CourseCategory = 'core' | 'skills' | 'dialect' | 'career' | 'life';

export type EcosystemLessonArchetype =
  | 'grammar'
  | 'listening'
  | 'reading'
  | 'speaking'
  | 'vocabulary'
  | 'practice'
  | 'review'
  | 'test';

export type LessonContentStatus = 'authored' | 'generated' | 'syllabus';

export interface LevelRecord {
  code: CurriculumLevel;
  label: string;
  title: LocalizedText;
  canDo: LocalizedText;
  summary: LocalizedText;
  accentGradient: string;
  sortOrder: number;
  moduleCount: number;
  lessonCount: number;
  authoredCount: number;
}

export interface ModuleRecord {
  id: string;
  levelCode: CurriculumLevel;
  moduleNumber: number;
  title: LocalizedText;
  canDo: LocalizedText;
  themeSlug: string;
  grammarFocus: string;
  vocabTag: LexiconCategory;
  prereqModuleId: string | null;
  lessons: LessonSummaryRecord[];
}

export interface LessonSummaryRecord {
  id: string;
  moduleId: string;
  levelCode: CurriculumLevel;
  lessonNumber: number;
  globalOrder: number;
  archetype: EcosystemLessonArchetype;
  title: LocalizedText;
  objective: LocalizedText;
  summary: LocalizedText;
  estimatedMinutes: number;
  status: LessonContentStatus;
  prevLessonId: string | null;
  nextLessonId: string | null;
  grammarTopicId: string | null;
}

export interface LexiconEntryRecord {
  id: string;
  english: string;
  translationRu: string;
  translationUk: string;
  ipa: string;
  cefr: CefrLevel;
  kind: EntryKind;
  pos: PartOfSpeech;
  categories: LexiconCategory[];
  meanings: string[];
  exampleEn: string;
  exampleRu: string;
  exampleUk: string;
  collocations: string[];
  synonyms: string[];
  antonyms: string[];
  wordForms: string[];
  usageNote: LocalizedText;
  commonMistake: LocalizedText | null;
}

export interface FullLessonRecord extends LessonSummaryRecord {
  grammarTitle: LocalizedText;
  grammarRule: LocalizedText;
  grammarExamples: string[];
  vocabIds: string[];
  vocabItems: LexiconEntryRecord[];
  pedagogy: UnitPedagogyPack | null;
}

export interface CourseRecord {
  id: string;
  slug: string;
  category: CourseCategory;
  title: LocalizedText;
  subtitle: LocalizedText;
  cefrFrom: CurriculumLevel;
  cefrTo: CefrLevel;
  estimatedHours: number;
  accentGradient: string;
  iconName: string;
  moduleIds: string[];
  grammarIds: string[];
  vocabCategories: LexiconCategory[];
  storyIds: string[];
  examIds: string[];
}

export interface GrammarExample {
  en: string;
  ru: string;
  uk: string;
}

export interface GrammarTopicRecord {
  id: string;
  cefr: CurriculumLevel;
  category: GrammarCategory;
  title: LocalizedText;
  explanation: LocalizedText;
  formula: string;
  affirmative: string;
  negative: string;
  question: string;
  examples: GrammarExample[];
  comparison: LocalizedText;
  exceptions: LocalizedText;
  commonMistakes: GrammarContrastPair[];
  exercises: (LessonChoiceQuestion | LessonClozeItem | LessonErrorFixItem)[];
  quiz: LessonChoiceQuestion[];
  linkedLessonIds?: string[];
}

export interface EcosystemOverview {
  levelsCount: number;
  modulesCount: number;
  lessonsCount: number;
  authoredLessonsCount: number;
  generatedLessonsCount: number;
  coursesCount: number;
  grammarTopicsCount: number;
  lexiconCount: number;
  categoryCounts: Record<LexiconCategory, number>;
  storiesCount: number;
  examsCount: number;
  readingCount: number;
  listeningCount: number;
  videoSpecsCount: number;
  openErrorsCount: number;
}

export type ReadingGenre =
  | 'short_story'
  | 'dialogue'
  | 'adapted_story'
  | 'article'
  | 'news'
  | 'true_event'
  | 'biography'
  | 'popular_science'
  | 'fiction'
  | 'classic_lit'
  | 'modern'
  | 'graded_reader';

export interface MediaGlossaryItem {
  word: string;
  ipa: string;
  translationRu: string;
  translationUk: string;
}

export interface ReadingMaterialRecord {
  id: string;
  cefr: CurriculumLevel;
  genre: ReadingGenre;
  topicTag: string;
  title: LocalizedText;
  authorNote: string;
  licenseType: 'original' | 'public_domain';
  estimatedMinutes: number;
  wordCount: number;
  paragraphsEn: string[];
  paragraphsRu: string[];
  paragraphsUk: string[];
  glossary: MediaGlossaryItem[];
  questions: LessonChoiceQuestion[];
  retellPrompt: LocalizedText;
  writingPrompt: LocalizedText;
}

export type ListeningFormat =
  | 'words'
  | 'phrases'
  | 'everyday_dialogue'
  | 'multi_speaker'
  | 'monologue'
  | 'interview'
  | 'story'
  | 'podcast'
  | 'news'
  | 'lecture'
  | 'natural_speech'
  | 'professional';

export interface ListeningSegment {
  speaker: string;
  textEn: string;
  textRu: string;
  textUk: string;
  accentHint: 'en-GB' | 'en-US';
}

export interface ListeningMaterialRecord {
  id: string;
  cefr: CurriculumLevel;
  format: ListeningFormat;
  accent: 'en-GB' | 'en-US';
  title: LocalizedText;
  summary: LocalizedText;
  durationSec: number;
  segments: ListeningSegment[];
  hardWords: MediaGlossaryItem[];
  questions: LessonChoiceQuestion[];
  dictationSentence: string;
  audioAssetId?: string | null;
  audioStatus?: 'audio_ready' | 'tts_fallback' | 'audio_pending';
}

export type VideoLessonType =
  | 'grammar_explainer'
  | 'vocabulary_explainer'
  | 'native_conversation'
  | 'everyday_scene'
  | 'travel_scenario'
  | 'interview'
  | 'mini_film'
  | 'story'
  | 'documentary'
  | 'professional'
  | 'accents'
  | 'lecture';

export type VideoPipelineStatus =
  | 'scenario_ready'
  | 'pipeline_ready'
  | 'generation_queued'
  | 'generating'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'linked_stream'
  | 'failed';

export interface VideoLessonSpec {
  id: string;
  cefr: CurriculumLevel;
  type: VideoLessonType;
  title: LocalizedText;
  summary: LocalizedText;
  durationSec: number;
  accent: 'en-GB' | 'en-US';
  status: VideoPipelineStatus;
  streamUrl: string | null;
  mediaAssetId?: string | null;
  subtitleAssetId?: string | null;
  subtitleUrl?: string | null;
  posterUrl?: string | null;
  integrationNote: LocalizedText;
  preWatchTask: LocalizedText;
  whileWatchCheck: LessonChoiceQuestion;
  postWatchPrompt: LocalizedText;
  keyLines: string[];
  vocab: MediaGlossaryItem[];
}

export type IntegrationSlotId =
  | 'ai_provider'
  | 'tts_provider'
  | 'video_generator'
  | 'video_hosting'
  | 'cloud_storage'
  | 'audio_storage'
  | 'media_processor';

export type IntegrationConnectionState = 'connected' | 'not_configured' | 'error';

export interface IntegrationStatusRecord {
  id: IntegrationSlotId;
  label: string;
  provider: string;
  status: IntegrationConnectionState;
  requiredEnvVars: string[];
  presentEnvVars: string[];
  fallbackNote: string;
  lastCheckedAt: string | null;
  latencyMs: number | null;
  lastError: string | null;
  usageHint: string | null;
  details: Record<string, string | number | boolean | null>;
}

export interface MediaAssetRecord {
  id: string;
  title: string;
  assetType: 'video' | 'audio' | 'subtitle' | 'poster';
  mimeType: string;
  sizeBytes: number;
  storageProvider: string;
  storageKey: string;
  publicUrl: string | null;
  streamUrl: string;
  linkedEntityType: string | null;
  linkedEntityId: string | null;
  status: 'ready' | 'processing' | 'failed';
  sha256: string;
  durationSec: number | null;
  createdAt: string;
}

export interface TtsVoiceSpec {
  id: string;
  label: string;
  accent: 'en-GB' | 'en-US';
  gender: 'female' | 'male' | 'neutral';
  provider: 'gemini_tts' | 'google_cloud_tts' | 'elevenlabs' | 'browser_fallback';
  model: string;
  styleHint: string;
}

export interface ContentQualityReport {
  lessonId: string;
  levelCode: CurriculumLevel;
  status: LessonContentStatus;
  qualityStatus: 'draft' | 'needs_review' | 'published';
  score: number;
  issues: string[];
  duplicateSignals: string[];
  version: number;
}

export interface VideoProgressRecord {
  videoId: string;
  lastPositionSec: number;
  completed: boolean;
  quizScore: number | null;
  updatedAt: string;
}


export type AiTutorMode =
  | 'grammar_tutor'
  | 'vocabulary_tutor'
  | 'speaking_partner'
  | 'writing_coach'
  | 'pronunciation_coach'
  | 'reading_assistant'
  | 'listening_coach'
  | 'exam_trainer'
  | 'free_conversation'
  | 'personal_teacher';

export type CorrectionIntensity = 'gentle' | 'balanced' | 'strict';

export interface AiCorrectionItem {
  original: string;
  improved: string;
  reason: string;
}

export interface AiTutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  corrections?: AiCorrectionItem[];
  tips?: string[];
  createdAt: string;
}

export interface AiTutorReply {
  reply: string;
  corrections: AiCorrectionItem[];
  tips: string[];
  suggestedFollowUps: string[];
}

export interface WritingEvaluationResult {
  overallScore: number;
  cefrEstimate: CefrLevel;
  scores: {
    grammar: number;
    vocabulary: number;
    coherence: number;
    task: number;
    naturalness: number;
  };
  correctedText: string;
  feedback: string;
  keyIssues: AiCorrectionItem[];
}

export interface UserErrorRecord {
  id: string;
  sourceType: 'lesson' | 'reading' | 'listening' | 'writing' | 'exam';
  sourceId: string;
  cefr: CurriculumLevel;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  resolved: boolean;
  attempts: number;
  createdAt: string;
}

export interface LearningAnalyticsSummary {
  totalEvents: number;
  readingCompleted: number;
  listeningCompleted: number;
  writingEvaluated: number;
  tutorTurns: number;
  lessonsCompletedEvents: number;
  openErrorsCount: number;
  resolvedErrorsCount: number;
  eventsByType: Record<string, number>;
  recentEvents: Array<{
    id: string;
    eventType: string;
    cefr: string | null;
    score: number | null;
    createdAt: string;
  }>;
  contentTotals: {
    levels: number;
    modules: number;
    lessonsTotal: number;
    lessonsAuthored: number;
    lessonsGenerated: number;
    courses: number;
    grammarTopics: number;
    lexiconEntries: number;
    readingMaterials: number;
    listeningMaterials: number;
    videoSpecs: number;
  };
}

