import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkSentenceAnswer,
  computeXpAndLevel,
  scorePronunciation,
  shuffleDeterministic,
  tokenizeSentence,
} from './lesson-helpers';

test('computeXpAndLevel calculates level, remainder XP, and percent accurately', () => {
  assert.deepEqual(computeXpAndLevel(0), {
    level: 1,
    currentLevelXp: 0,
    nextLevelXp: 120,
    progressPercent: 0,
  });
  assert.deepEqual(computeXpAndLevel(180), {
    level: 2,
    currentLevelXp: 60,
    nextLevelXp: 120,
    progressPercent: 50,
  });
});

test('tokenizeSentence and checkSentenceAnswer validate word tiles ignoring punctuation', () => {
  const target = 'I drink coffee every morning.';
  const tokens = tokenizeSentence(target);
  assert.deepEqual(tokens, ['I', 'drink', 'coffee', 'every', 'morning']);
  assert.equal(checkSentenceAnswer(tokens, target), true);
  assert.equal(checkSentenceAnswer(['drink', 'I', 'coffee'], target), false);
});

test('shuffleDeterministic preserves items and returns consistent order', () => {
  const input = ['a', 'b', 'c', 'd', 'e'];
  const first = shuffleDeterministic(input, 42);
  const second = shuffleDeterministic(input, 42);
  assert.deepEqual(first, second);
  assert.deepEqual([...first].sort(), input);
});

test('scorePronunciation returns proportional word-match accuracy', () => {
  assert.equal(scorePronunciation('do you understand this word', 'Do you understand this word?'), 100);
  assert.equal(scorePronunciation('do you know this', 'Do you understand this word?'), 60);
  assert.equal(scorePronunciation('', 'Hello world'), 0);
});
