import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveDisplayNameFromEmail,
  evaluatePasswordStrength,
  isValidEmail,
  normalizeEmail,
  validateAuthForm,
} from './auth-validation';

test('normalizeEmail trims and lowercases input', () => {
  assert.equal(normalizeEmail('  Aura.User@Example.COM  '), 'aura.user@example.com');
});

test('isValidEmail accepts valid emails and rejects malformed ones', () => {
  assert.equal(isValidEmail('learner@aura.app'), true);
  assert.equal(isValidEmail('name.surname+tag@gmail.com'), true);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);
});

test('evaluatePasswordStrength scores empty, weak, fair, good, and strong passwords', () => {
  assert.deepEqual(evaluatePasswordStrength(''), { score: 0, labelKey: 'empty' });
  assert.deepEqual(evaluatePasswordStrength('abc'), { score: 1, labelKey: 'weak' });
  assert.deepEqual(evaluatePasswordStrength('abcdef12'), { score: 2, labelKey: 'fair' });
  assert.deepEqual(evaluatePasswordStrength('AuraLearn2026'), { score: 3, labelKey: 'good' });
  assert.deepEqual(evaluatePasswordStrength('AuraLearn!2026'), { score: 4, labelKey: 'strong' });
});

test('validateAuthForm catches missing and invalid fields on sign in', () => {
  const empty = validateAuthForm({ mode: 'signin', email: '', password: '' });
  assert.equal(empty.valid, false);
  assert.equal(empty.fieldErrors.email, 'email_required');
  assert.equal(empty.fieldErrors.password, 'password_required');

  const shortPwd = validateAuthForm({
    mode: 'signin',
    email: 'test@example.com',
    password: '123',
  });
  assert.equal(shortPwd.valid, false);
  assert.equal(shortPwd.fieldErrors.password, 'password_too_short');

  const ok = validateAuthForm({
    mode: 'signin',
    email: 'test@example.com',
    password: 'securePassword',
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.fieldErrors, {});
});

test('validateAuthForm enforces password confirmation and displayName length on sign up', () => {
  const mismatch = validateAuthForm({
    mode: 'signup',
    email: 'user@example.com',
    password: 'password123',
    confirmPassword: 'password456',
    displayName: 'A'.repeat(81),
  });
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.fieldErrors.confirmPassword, 'confirm_mismatch');
  assert.equal(mismatch.fieldErrors.displayName, 'name_too_long');

  const valid = validateAuthForm({
    mode: 'signup',
    email: 'user@example.com',
    password: 'password123',
    confirmPassword: 'password123',
    displayName: 'Даниил',
  });
  assert.equal(valid.valid, true);
});

test('validateAuthForm only requires email in reset mode', () => {
  const result = validateAuthForm({
    mode: 'reset',
    email: 'user@example.com',
    password: '',
  });
  assert.equal(result.valid, true);
});

test('deriveDisplayNameFromEmail builds friendly capitalized name', () => {
  assert.equal(deriveDisplayNameFromEmail('daniil.koval@gmail.com'), 'Daniil Koval');
  assert.equal(deriveDisplayNameFromEmail('@domain.com'), 'Learner');
});
