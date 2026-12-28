export interface XpLevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export function computeXpAndLevel(totalXp: number): XpLevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const XP_PER_LEVEL = 120;
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / XP_PER_LEVEL) * 100));
  return {
    level,
    currentLevelXp,
    nextLevelXp: XP_PER_LEVEL,
    progressPercent,
  };
}

export function normalizeTextForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSentence(sentence: string): string[] {
  return sentence
    .trim()
    .replace(/[.,!?;:"()]+/g, '')
    .split(/\s+/)
    .filter(Boolean);
}

export function shuffleDeterministic<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let state = Math.abs(seed) + 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    state = (state * 16807) % 2147483647;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function checkSentenceAnswer(selectedWords: string[], targetSentence: string): boolean {
  const built = normalizeTextForMatch(selectedWords.join(' '));
  const expected = normalizeTextForMatch(targetSentence);
  return built.length > 0 && built === expected;
}

export function scorePronunciation(spokenText: string, targetSentence: string): number {
  const targetTokens = normalizeTextForMatch(targetSentence).split(' ').filter(Boolean);
  if (targetTokens.length === 0) return 0;
  const spokenSet = new Set(normalizeTextForMatch(spokenText).split(' ').filter(Boolean));
  let matched = 0;
  for (const token of targetTokens) {
    if (spokenSet.has(token)) matched += 1;
  }
  return Math.round((matched / targetTokens.length) * 100);
}
