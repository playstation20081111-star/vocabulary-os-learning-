import type {
  CefrLevel,
  CurriculumLevel,
  CurriculumUnit,
  GrammarContrastPair,
  LessonChoiceQuestion,
  LessonClozeItem,
  LessonErrorFixItem,
  LessonReadingBlock,
  LessonRegisterUpgradeItem,
  LocalizedText,
  UnitArchetype,
  UnitMasteryRecord,
  UnitPedagogyPack,
  VocabEntry,
} from '../contracts/models';
import { shuffleDeterministic, tokenizeSentence } from './lesson-helpers';

export const MASTERY_THRESHOLD_PERCENT = 85;

export type LessonStep =
  | {
      id: string;
      kind: 'concept';
      unit: CurriculumUnit;
      contrasts: GrammarContrastPair[];
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'flashcard';
      word: VocabEntry;
      index: number;
      total: number;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'grammar_choice';
      item: LessonChoiceQuestion;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'cloze';
      item: LessonClozeItem;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'error_fix';
      item: LessonErrorFixItem;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'register_upgrade';
      item: LessonRegisterUpgradeItem;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'listen_pick';
      target: VocabEntry;
      options: VocabEntry[];
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'read_comprehend';
      block: LessonReadingBlock;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'build_sentence';
      sentence: string;
      tiles: string[];
      hint?: LocalizedText;
      retry?: boolean;
    }
  | {
      id: string;
      kind: 'speak_drill';
      speakingTarget: string;
      speakingPrompt?: LocalizedText;
      writingPrompt?: LocalizedText;
      writingAnswer: string;
      retry?: boolean;
    };

export function getCefrBandForCurriculum(level: CurriculumLevel): CefrLevel {
  return level === 'A0' ? 'A1' : level;
}

/**
 * Picks strictly same-CEFR distractors (never leaking A1 words into C1/C2 exercises).
 * Prefers matching part of speech first so choices are genuinely plausible.
 */
export function pickSameLevelDistractors(
  target: VocabEntry,
  pool: VocabEntry[],
  level: CurriculumLevel,
  count = 3,
  seed = 1
): VocabEntry[] {
  const band = getCefrBandForCurriculum(level);
  const targetKey = target.english.trim().toLowerCase();

  const seen = new Set<string>([targetKey]);
  const sameBandAll: VocabEntry[] = [];
  for (const item of pool) {
    if (item.cefr !== band || item.id === target.id) continue;
    const key = item.english.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    sameBandAll.push(item);
  }

  const samePos = shuffleDeterministic(
    sameBandAll.filter((item) => item.pos === target.pos),
    seed * 17 + 3
  );
  const otherPos = shuffleDeterministic(
    sameBandAll.filter((item) => item.pos !== target.pos),
    seed * 29 + 11
  );

  return [...samePos, ...otherPos].slice(0, Math.max(0, count));
}

function makeListenStep(
  id: string,
  target: VocabEntry,
  allEntries: VocabEntry[],
  level: CurriculumLevel,
  seed: number
): LessonStep {
  const distractors = pickSameLevelDistractors(target, allEntries, level, 3, seed);
  const options = shuffleDeterministic([target, ...distractors], seed * 37 + 7);
  return {
    id,
    kind: 'listen_pick',
    target,
    options,
  };
}

function makeBuildStep(
  id: string,
  sentence: string,
  seed: number,
  hint?: LocalizedText
): LessonStep {
  const tiles = shuffleDeterministic(tokenizeSentence(sentence), seed * 19 + 5);
  return {
    id,
    kind: 'build_sentence',
    sentence,
    tiles,
    hint,
  };
}

export function buildLessonSteps(
  unit: CurriculumUnit,
  words: VocabEntry[],
  allEntries: VocabEntry[],
  pedagogy: UnitPedagogyPack
): LessonStep[] {
  const steps: LessonStep[] = [];
  const archetype: UnitArchetype = unit.archetype ?? 'grammar';
  const seedBase = Math.max(1, unit.order);

  const pushConcept = () => {
    steps.push({
      id: `${unit.id}:concept`,
      kind: 'concept',
      unit,
      contrasts: pedagogy.contrasts ?? [],
    });
  };

  const pushFlashcards = (maxCount: number) => {
    const slice = words.slice(0, maxCount);
    slice.forEach((word, index) => {
      steps.push({
        id: `${unit.id}:card:${word.id}`,
        kind: 'flashcard',
        word,
        index,
        total: slice.length,
      });
    });
  };

  const pushGrammarChecks = (maxCount?: number) => {
    const list =
      typeof maxCount === 'number'
        ? pedagogy.grammarChecks.slice(0, maxCount)
        : pedagogy.grammarChecks;
    list.forEach((item) => {
      steps.push({
        id: `${unit.id}:grammar:${item.id}`,
        kind: 'grammar_choice',
        item,
      });
    });
  };

  const pushCloze = (maxCount?: number) => {
    const list =
      typeof maxCount === 'number'
        ? pedagogy.clozeItems.slice(0, maxCount)
        : pedagogy.clozeItems;
    list.forEach((item) => {
      steps.push({
        id: `${unit.id}:cloze:${item.id}`,
        kind: 'cloze',
        item,
      });
    });
  };

  const pushErrorFixes = () => {
    (pedagogy.errorFixes ?? []).forEach((item) => {
      steps.push({
        id: `${unit.id}:err:${item.id}`,
        kind: 'error_fix',
        item,
      });
    });
  };

  const pushRegisterUpgrades = () => {
    (pedagogy.registerUpgrades ?? []).forEach((item) => {
      steps.push({
        id: `${unit.id}:reg:${item.id}`,
        kind: 'register_upgrade',
        item,
      });
    });
  };

  const pushReading = () => {
    if (!pedagogy.reading) return;
    steps.push({
      id: `${unit.id}:read`,
      kind: 'read_comprehend',
      block: pedagogy.reading,
    });
  };

  const pushListen = (maxCount: number) => {
    words.slice(0, maxCount).forEach((target, idx) => {
      steps.push(
        makeListenStep(
          `${unit.id}:listen:${target.id}`,
          target,
          allEntries,
          unit.level,
          seedBase * 13 + idx
        )
      );
    });
  };

  const pushBuild = () => {
    const sentence = pedagogy.buildSentence ?? unit.grammarExamples[0] ?? words[0]?.exampleEn;
    if (!sentence) return;
    steps.push(makeBuildStep(`${unit.id}:build`, sentence, seedBase));
  };

  const pushSpeak = () => {
    steps.push({
      id: `${unit.id}:speak`,
      kind: 'speak_drill',
      speakingTarget: pedagogy.speakingTarget,
      speakingPrompt: pedagogy.speakingPrompt,
      writingPrompt: pedagogy.writingPrompt,
      writingAnswer: pedagogy.writingAnswer,
    });
  };

  if (archetype === 'grammar') {
    pushConcept();
    pushGrammarChecks();
    pushCloze();
    pushErrorFixes();
    pushBuild();
    pushFlashcards(3);
    pushRegisterUpgrades();
    pushSpeak();
  } else if (archetype === 'listening') {
    pushConcept();
    pushFlashcards(3);
    pushListen(3);
    pushCloze(1);
    pushGrammarChecks(1);
    pushSpeak();
  } else if (archetype === 'reading') {
    pushConcept();
    pushReading();
    pushCloze();
    pushRegisterUpgrades();
    pushErrorFixes();
    pushGrammarChecks(1);
    pushFlashcards(2);
    pushBuild();
  } else {
    // speaking
    pushConcept();
    pushFlashcards(2);
    pushListen(2);
    pushRegisterUpgrades();
    pushBuild();
    pushGrammarChecks(1);
    pushSpeak();
  }

  return steps;
}

/**
 * Builds a concise 5-minute adaptive review using the user's due/learning dictionary entries
 * while keeping listening distractors strictly locked to each target word's own CEFR band.
 */
export function buildAdaptiveReviewSteps(
  entries: VocabEntry[],
  preferredLevel?: CurriculumLevel
): LessonStep[] {
  const band = preferredLevel ? getCefrBandForCurriculum(preferredLevel) : undefined;
  const due = entries.filter((e) => e.status === 'review' || e.status === 'learning');
  const poolSource = due.length >= 3 ? due : entries;
  const prioritized = band
    ? [
        ...poolSource.filter((e) => e.cefr === band),
        ...poolSource.filter((e) => e.cefr !== band),
      ]
    : poolSource;

  const selected = prioritized.slice(0, 6);
  if (selected.length === 0) return [];

  const steps: LessonStep[] = [];
  const cardSet = selected.slice(0, 3);
  cardSet.forEach((word, index) => {
    steps.push({
      id: `review:card:${word.id}`,
      kind: 'flashcard',
      word,
      index,
      total: cardSet.length,
    });
  });

  selected.slice(0, 2).forEach((target, idx) => {
    steps.push(
      makeListenStep(
        `review:listen:${target.id}`,
        target,
        entries,
        target.cefr,
        101 + idx * 17
      )
    );
  });

  const sentenceSource = selected.find((e) => e.exampleEn && tokenizeSentence(e.exampleEn).length >= 4);
  if (sentenceSource) {
    steps.push(makeBuildStep(`review:build:${sentenceSource.id}`, sentenceSource.exampleEn, 73));
  }

  const speakWord = sentenceSource ?? selected[0];
  steps.push({
    id: `review:speak:${speakWord.id}`,
    kind: 'speak_drill',
    speakingTarget: speakWord.exampleEn || speakWord.english,
    writingAnswer: speakWord.english,
  });

  return steps;
}

/**
 * Re-queues a missed graded exercise once at the end of the lesson queue so the learner
 * leaves having actually corrected every mistake — without risking infinite loops.
 */
export function requeueMissedStep(
  queue: LessonStep[],
  _currentIndex: number,
  step: LessonStep
): LessonStep[] {
  if (step.retry) return queue;
  if (step.kind === 'concept' || step.kind === 'flashcard') return queue;

  const retryId = `${step.id}__retry`;
  if (queue.some((item) => item.id === retryId)) return queue;

  return [...queue, { ...step, id: retryId, retry: true }];
}

export function computeMasteryUpdate(
  prev: UnitMasteryRecord | undefined,
  correct: number,
  total: number,
  nowIso: string
): UnitMasteryRecord {
  const safeTotal = Math.max(1, total);
  const safeCorrect = Math.max(0, Math.min(safeTotal, correct));
  const accuracy = Math.round((safeCorrect / safeTotal) * 100);
  const bestAccuracy = prev ? Math.max(prev.bestAccuracy, accuracy) : accuracy;
  return {
    attempts: (prev?.attempts ?? 0) + 1,
    bestAccuracy,
    mastered: bestAccuracy >= MASTERY_THRESHOLD_PERCENT,
    lastPracticedAt: nowIso,
  };
}
