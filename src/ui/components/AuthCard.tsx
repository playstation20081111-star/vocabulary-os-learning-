import React, { useCallback, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Mail,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import type { AuthFieldErrorCode, AuthMode } from '../../contracts/models';
import { evaluatePasswordStrength, validateAuthForm } from '../../utils/auth-validation';
import { triggerHaptic } from '../../utils/haptics';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';
import { LegalModal, type LegalDocKind } from './LegalModal';

const PRIMARY_AUTH_MODES: Array<'signin' | 'signup'> = ['signin', 'signup'];

type FieldErrorsMap = Partial<
  Record<'email' | 'password' | 'confirmPassword' | 'displayName', AuthFieldErrorCode>
>;

export function AuthCard() {
  const { dict } = useI18n();
  const { signInWithEmail, signUpWithEmail, sendPasswordReset, signInWithProvider, continueAsGuest } =
    useAuth();

  const cardRef = useRef<HTMLDivElement | null>(null);
  const headingId = useId();
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorsMap>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerInfo, setBannerInfo] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocKind | null>(null);

  const activeTabIndex = mode === 'signup' ? 1 : 0;
  const strength = evaluatePasswordStrength(password);

  const clearFeedback = useCallback(() => {
    setFieldErrors({});
    setBannerError(null);
    setBannerInfo(null);
    setBannerSuccess(null);
  }, []);

  const switchMode = useCallback(
    (nextMode: AuthMode) => {
      if (nextMode === mode) return;
      triggerHaptic('selection');
      setMode(nextMode);
      clearFeedback();
    },
    [clearFeedback, mode]
  );

  // Subtle pointer-reactive light refraction on the Liquid Glass surface
  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || event.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--mx', `${x.toFixed(1)}%`);
    el.style.setProperty('--my', `${y.toFixed(1)}%`);
    el.style.setProperty('--sheen-opacity', '0.88');
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '0%');
    el.style.setProperty('--sheen-opacity', '0.52');
  }, []);

  const handleProviderClick = useCallback(
    async (provider: 'google' | 'apple') => {
      if (busy) return;
      clearFeedback();
      setBusy(true);
      try {
        const result = await signInWithProvider(provider);
        if (!result.ok) {
          triggerHaptic('error');
          const errCode = result.errorCode ?? 'auth_failed';
          if (errCode === 'popup_closed') {
            setBannerInfo(dict.errors[errCode]);
          } else {
            setBannerError(dict.errors[errCode]);
          }
        } else {
          triggerHaptic('success');
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, clearFeedback, dict.errors, signInWithProvider]
  );

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (busy) return;

      setBannerError(null);
      setBannerInfo(null);
      setBannerSuccess(null);

      const validation = validateAuthForm({
        mode,
        email,
        password,
        confirmPassword,
        displayName,
      });

      if (!validation.valid) {
        triggerHaptic('error');
        setFieldErrors(validation.fieldErrors);
        return;
      }

      setFieldErrors({});
      setBusy(true);

      try {
        if (mode === 'signin') {
          const result = await signInWithEmail(email, password);
          if (!result.ok && result.errorCode) {
            triggerHaptic('error');
            setBannerError(dict.errors[result.errorCode]);
          } else {
            triggerHaptic('success');
          }
        } else if (mode === 'signup') {
          const result = await signUpWithEmail(email, password, displayName);
          if (!result.ok && result.errorCode) {
            triggerHaptic('error');
            setBannerError(dict.errors[result.errorCode]);
          } else {
            triggerHaptic('success');
          }
        } else {
          const result = await sendPasswordReset(email);
          if (!result.ok && result.errorCode) {
            triggerHaptic('error');
            setBannerError(dict.errors[result.errorCode]);
          } else {
            triggerHaptic('success');
            setBannerSuccess(dict.notices.resetSent);
          }
        }
      } finally {
        setBusy(false);
      }
    },
    [
      busy,
      confirmPassword,
      dict.errors,
      dict.notices.resetSent,
      displayName,
      email,
      mode,
      password,
      sendPasswordReset,
      signInWithEmail,
      signUpWithEmail,
    ]
  );

  const title =
    mode === 'signin'
      ? dict.header.signinTitle
      : mode === 'signup'
      ? dict.header.signupTitle
      : dict.header.resetTitle;

  const strengthColor =
    strength.score <= 1
      ? 'bg-rose-500'
      : strength.score === 2
      ? 'bg-amber-500'
      : strength.score === 3
      ? 'bg-sky-500'
      : 'bg-emerald-500';

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="liquid-glass-panel w-full rounded-[32px] p-5 sm:p-6 flex flex-col gap-4 sm:gap-5"
    >
      {/* Mode Segmented Control (Sign In / Sign Up) or clean Reset Back Header */}
      {mode !== 'reset' ? (
        <div
          role="tablist"
          aria-label={dict.tabs.ariaLabel}
          className="liquid-track relative grid grid-cols-2 p-1 rounded-2xl w-full"
        >
          <span
            aria-hidden="true"
            className="liquid-thumb absolute top-1 bottom-1 left-1 rounded-xl pointer-events-none"
            style={{
              width: 'calc((100% - 8px) / 2)',
              transform: `translate3d(${activeTabIndex * 100}%, 0, 0)`,
            }}
          />
          {PRIMARY_AUTH_MODES.map((tabMode) => {
            const isActive = mode === tabMode;
            return (
              <button
                key={tabMode}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchMode(tabMode)}
                className={`relative z-10 min-h-[44px] px-3 text-[14px] font-semibold rounded-xl transition-colors duration-200 whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] ${
                  isActive
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {dict.tabs[tabMode]}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer rounded-lg py-1"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dict.actions.backToSignIn}</span>
          </button>
        </div>
      )}

      {/* Compact Heading */}
      <div className="overflow-hidden">
        <div key={mode} className="glass-swap-in flex flex-col gap-1">
          <h2
            id={headingId}
            className="font-display text-[22px] font-bold tracking-[-0.025em] leading-[1.2] text-[var(--ink-primary)] [text-wrap:balance]"
          >
            {title}
          </h2>
          {mode === 'reset' && (
            <p className="text-[13px] leading-snug text-[var(--ink-secondary)]">
              {dict.header.resetSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* OAuth Providers on Sign In & Sign Up */}
      {mode !== 'reset' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <LiquidButton
              variant="glass"
              haptic="medium"
              disabled={busy}
              onClick={() => handleProviderClick('google')}
              className="h-12 px-3.5 rounded-2xl text-[14px] font-medium w-full"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                className="shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.6-5 6.8-5z"
                />
              </svg>
              <span className="truncate">Google</span>
            </LiquidButton>

            <LiquidButton
              variant="glass"
              haptic="medium"
              disabled={busy}
              onClick={() => handleProviderClick('apple')}
              className="h-12 px-3.5 rounded-2xl text-[14px] font-medium w-full"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="shrink-0"
                aria-hidden="true"
              >
                <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
              </svg>
              <span className="truncate">Apple</span>
            </LiquidButton>
          </div>

          <div className="flex items-center gap-3 text-[12px] leading-none text-[var(--ink-muted)]">
            <span className="h-px flex-1 bg-[var(--divider-hairline)] translate-y-[1px]" aria-hidden="true" />
            <span>{dict.providers.orDivider}</span>
            <span className="h-px flex-1 bg-[var(--divider-hairline)] translate-y-[1px]" aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Main Auth Form */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        {mode === 'signup' && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={nameId}
              className="text-[13px] font-medium text-[var(--ink-secondary)]"
            >
              {dict.fields.displayNameLabel}
            </label>
            <input
              id={nameId}
              type="text"
              autoComplete="name"
              maxLength={80}
              value={displayName}
              aria-invalid={Boolean(fieldErrors.displayName)}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (fieldErrors.displayName) {
                  setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
                }
              }}
              placeholder={dict.fields.displayNamePlaceholder}
              className="liquid-input h-11 w-full rounded-2xl px-4 text-[15px]"
            />
            {fieldErrors.displayName && (
              <p className="text-[12.5px] text-[var(--danger-ink)] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{dict.errors[fieldErrors.displayName]}</span>
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={emailId}
            className="text-[13px] font-medium text-[var(--ink-secondary)]"
          >
            {dict.fields.emailLabel}
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            aria-invalid={Boolean(fieldErrors.email)}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            placeholder={dict.fields.emailPlaceholder}
            className="liquid-input h-11 w-full rounded-2xl px-4 text-[15px]"
          />
          {fieldErrors.email && (
            <p className="text-[12.5px] text-[var(--danger-ink)] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{dict.errors[fieldErrors.email]}</span>
            </p>
          )}
        </div>

        {mode !== 'reset' && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={passwordId}
                className="text-[13px] font-medium text-[var(--ink-secondary)]"
              >
                {dict.fields.passwordLabel}
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[12.5px] font-medium text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded"
                >
                  {dict.actions.forgotPassword}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id={passwordId}
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder={
                  mode === 'signin'
                    ? dict.fields.passwordPlaceholderSignin
                    : dict.fields.passwordPlaceholder
                }
                className="liquid-input h-11 w-full rounded-2xl pl-4 pr-12 text-[15px]"
              />
              <button
                type="button"
                aria-label={showPassword ? dict.fields.hidePassword : dict.fields.showPassword}
                aria-pressed={showPassword}
                onClick={() => {
                  triggerHaptic('selection');
                  setShowPassword((prev) => !prev);
                }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--glass-bg-subtle)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <Eye className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-[12.5px] text-[var(--danger-ink)] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{dict.errors[fieldErrors.password]}</span>
              </p>
            )}

            {/* Password strength indicator on Sign Up (dual-coded with label) */}
            {mode === 'signup' && password.length > 0 && (
              <div className="pt-1 flex flex-col gap-1.5">
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-colors duration-200 ${
                        step <= strength.score ? strengthColor : 'bg-[var(--divider-hairline)]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
                  <span>{dict.fields.strengthTitle}</span>
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {dict.fields.strengthLevels[strength.labelKey]}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'signup' && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={confirmId}
              className="text-[13px] font-medium text-[var(--ink-secondary)]"
            >
              {dict.fields.confirmPasswordLabel}
            </label>
            <div className="relative">
              <input
                id={confirmId}
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                placeholder={dict.fields.confirmPasswordPlaceholder}
                className="liquid-input h-11 w-full rounded-2xl pl-4 pr-12 text-[15px]"
              />
              <button
                type="button"
                aria-label={
                  showConfirmPassword ? dict.fields.hidePassword : dict.fields.showPassword
                }
                aria-pressed={showConfirmPassword}
                onClick={() => {
                  triggerHaptic('selection');
                  setShowConfirmPassword((prev) => !prev);
                }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--glass-bg-subtle)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <Eye className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="text-[12.5px] text-[var(--danger-ink)] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{dict.errors[fieldErrors.confirmPassword]}</span>
              </p>
            )}
          </div>
        )}

        {/* Inline Status Banners */}
        {bannerError && (
          <div
            role="alert"
            className="glass-swap-in flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-[13px] leading-[1.45] border"
            style={{
              backgroundColor: 'var(--danger-bg)',
              borderColor: 'var(--danger-border)',
              color: 'var(--danger-ink)',
            }}
          >
            <AlertCircle className="w-[17px] h-[17px] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{bannerError}</span>
          </div>
        )}

        {bannerInfo && (
          <div
            role="status"
            className="glass-swap-in flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-[13px] leading-[1.45] border"
            style={{
              backgroundColor: 'var(--info-bg)',
              borderColor: 'var(--info-border)',
              color: 'var(--info-ink)',
            }}
          >
            <Info className="w-[17px] h-[17px] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{bannerInfo}</span>
          </div>
        )}

        {bannerSuccess && (
          <div
            role="status"
            className="glass-swap-in flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-[13px] leading-[1.45] border"
            style={{
              backgroundColor: 'var(--success-bg)',
              borderColor: 'var(--success-border)',
              color: 'var(--success-ink)',
            }}
          >
            <CheckCircle2 className="w-[17px] h-[17px] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{bannerSuccess}</span>
          </div>
        )}

        <LiquidButton
          type="submit"
          variant="primary"
          haptic="medium"
          disabled={busy}
          className="h-12 w-full rounded-2xl text-[15px] font-semibold mt-1"
        >
          {mode === 'reset' ? (
            <Mail className="w-[17px] h-[17px] shrink-0" strokeWidth={1.9} aria-hidden="true" />
          ) : null}
          <span>
            {busy
              ? dict.actions.submitting
              : mode === 'signin'
              ? dict.actions.submitSignIn
              : mode === 'signup'
              ? dict.actions.submitSignUp
              : dict.actions.submitReset}
          </span>
          {!busy && mode !== 'reset' && (
            <ArrowRight className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
          )}
        </LiquidButton>
      </form>

      {/* Secondary Action: Guest offline mode or back to sign in */}
      <div>
        {mode === 'reset' ? (
          <LiquidButton
            variant="glass"
            haptic="light"
            disabled={busy}
            onClick={() => switchMode('signin')}
            className="h-12 w-full rounded-2xl text-[14.5px] font-medium"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dict.actions.backToSignIn}</span>
          </LiquidButton>
        ) : (
          <LiquidButton
            variant="glass"
            haptic="light"
            disabled={busy}
            onClick={() => {
              triggerHaptic('success');
              continueAsGuest();
            }}
            className="h-12 w-full rounded-2xl text-[14.5px] font-medium"
          >
            <UserRound className="w-4 h-4 shrink-0" strokeWidth={1.85} aria-hidden="true" />
            <span>{dict.actions.continueAsGuest}</span>
          </LiquidButton>
        )}
      </div>

      {/* Legal Acceptance Links (Privacy Policy & Terms of Service) */}
      <p className="text-center text-[11.5px] leading-relaxed text-[var(--ink-muted)] px-1">
        {dict.footer.consentPrefix}{' '}
        <button
          type="button"
          onClick={() => setLegalDoc('terms')}
          className="font-semibold text-[var(--accent-primary)] hover:underline underline-offset-2 cursor-pointer"
        >
          {dict.footer.termsLink}
        </button>{' '}
        {dict.footer.consentAnd}{' '}
        <button
          type="button"
          onClick={() => setLegalDoc('privacy')}
          className="font-semibold text-[var(--accent-primary)] hover:underline underline-offset-2 cursor-pointer"
        >
          {dict.footer.privacyLink}
        </button>
        .
      </p>

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} onSwitchDoc={setLegalDoc} />
    </div>
  );
}
