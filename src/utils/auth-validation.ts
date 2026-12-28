import type {
  AuthFieldErrorCode,
  AuthMode,
  PasswordStrengthLevel,
  PasswordStrengthResult,
} from '../contracts/models';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return email.length > 0 && email.length <= 254 && EMAIL_PATTERN.test(email);
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return { score: 0, labelKey: 'empty' };
  }

  let points = 0;
  if (password.length >= 6) points += 1;
  if (password.length >= 10) points += 1;
  if (/[a-zа-яёіїєґ]/i.test(password) && /\d/.test(password)) points += 1;
  if (/[A-ZА-ЯЁІЇЄҐ]/.test(password) && /[^A-Za-zА-Яа-яЁёІіЇїЄєҐґ0-9]/.test(password)) {
    points += 1;
  }

  const clamped = Math.min(4, Math.max(1, points)) as PasswordStrengthLevel;
  const labelMap: Record<PasswordStrengthLevel, PasswordStrengthResult['labelKey']> = {
    0: 'empty',
    1: 'weak',
    2: 'fair',
    3: 'good',
    4: 'strong',
  };

  return {
    score: clamped,
    labelKey: labelMap[clamped],
  };
}

export interface AuthFormInput {
  mode: AuthMode;
  email: string;
  password: string;
  confirmPassword?: string;
  displayName?: string;
}

export interface AuthValidationResult {
  valid: boolean;
  fieldErrors: Partial<Record<'email' | 'password' | 'confirmPassword' | 'displayName', AuthFieldErrorCode>>;
}

export function validateAuthForm(input: AuthFormInput): AuthValidationResult {
  const fieldErrors: AuthValidationResult['fieldErrors'] = {};
  const email = normalizeEmail(input.email);

  if (!email) {
    fieldErrors.email = 'email_required';
  } else if (!isValidEmail(email)) {
    fieldErrors.email = 'email_invalid';
  }

  if (input.mode === 'reset') {
    return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
  }

  if (!input.password) {
    fieldErrors.password = 'password_required';
  } else if (input.password.length < 6) {
    fieldErrors.password = 'password_too_short';
  }

  if (input.mode === 'signup') {
    const trimmedName = (input.displayName ?? '').trim();
    if (trimmedName.length > 80) {
      fieldErrors.displayName = 'name_too_long';
    }

    if (!input.confirmPassword) {
      fieldErrors.confirmPassword = 'confirm_required';
    } else if (input.password !== input.confirmPassword) {
      fieldErrors.confirmPassword = 'confirm_mismatch';
    }
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function deriveDisplayNameFromEmail(email: string): string {
  const localPart = normalizeEmail(email).split('@')[0] ?? '';
  const cleaned = localPart.replace(/[._-]+/g, ' ').trim();
  if (!cleaned) return 'Learner';
  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
