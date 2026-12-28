import { CheckCircle2, LogOut, Minus, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../../app/AuthContext';
import {
  applyAppUpdate,
  checkForAppUpdates,
  getUpdateState,
  setAutoUpdateEnabled,
  subscribeUpdateState,
  type AppUpdateState,
} from '../../app/pwa-updater';
import type { AccentPreference, ThemeMode } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { useI18n } from '../i18n';
import { LanguageSegmented } from './LanguageSegmented';
import { LiquidButton } from './LiquidButton';
import { LiquidToggle } from './LiquidToggle';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  showAccount?: boolean;
  onAfterSignOut?: () => void;
}

export function SettingsPanel({ showAccount = false, onAfterSignOut }: SettingsPanelProps) {
  const {
    user,
    preferences,
    setLanguage,
    setTheme,
    setAccent,
    setDailyGoalReviews,
    toggleHaptics,
    signOut,
  } = useAuth();
  const { dict } = useI18n();
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => getUpdateState());

  useEffect(() => {
    return subscribeUpdateState(setUpdateState);
  }, []);

  const lang = preferences.uiLanguage;
  const updateCopy = {
    sectionTitle: lang === 'uk' ? 'Оновлення застосунку' : lang === 'ru' ? 'Обновление приложения' : 'App Updates',
    autoTitle: lang === 'uk' ? 'Автооновлення' : lang === 'ru' ? 'Автообновление' : 'Auto-update',
    autoHint:
      lang === 'uk'
        ? 'Оновлювати версію автоматично при поверненні у застосунок'
        : lang === 'ru'
        ? 'Обновлять версию автоматически при возвращении в приложение'
        : 'Install new versions automatically when reopening the app',
    checkBtn:
      lang === 'uk'
        ? 'Перевірити оновлення'
        : lang === 'ru'
        ? 'Проверить обновления'
        : 'Check for updates',
    checkingBtn:
      lang === 'uk'
        ? 'Перевіряю…'
        : lang === 'ru'
        ? 'Проверяю…'
        : 'Checking…',
    installNowBtn:
      lang === 'uk'
        ? 'Оновити зараз'
        : lang === 'ru'
        ? 'Обновить сейчас'
        : 'Update now',
    updatingBtn:
      lang === 'uk'
        ? 'Оновлюється…'
        : lang === 'ru'
        ? 'Обновляется…'
        : 'Updating…',
    upToDate:
      lang === 'uk'
        ? 'Встановлено актуальну версію'
        : lang === 'ru'
        ? 'Установлена актуальная версия'
        : 'You are on the latest version',
    availableHint:
      lang === 'uk'
        ? 'Вийшла нова версія — оновіть в 1 клік без перевстановлення.'
        : lang === 'ru'
        ? 'Доступна новая версия — обновите в 1 клик без переустановки.'
        : 'A new version is ready — update in one tap without reinstalling.',
    forceRefresh:
      lang === 'uk'
        ? 'Оновити кеш примусово'
        : lang === 'ru'
        ? 'Принудительно обновить'
        : 'Force refresh',
  };

  const themes: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: dict.theme.light },
    { value: 'dark', label: dict.theme.dark },
  ];

  const accents: { value: AccentPreference; label: string }[] = [
    { value: 'en-GB', label: 'UK' },
    { value: 'en-US', label: 'US' },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Interface Language — moved strictly into Settings */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
            {dict.settings.languageLabel}
          </span>
          <span className="text-[12.5px] text-[var(--ink-muted)]">
            {dict.settings.languageHint}
          </span>
        </div>
        <LanguageSegmented value={preferences.uiLanguage} onChange={setLanguage} fullWidth />
      </div>

      <div className="h-px bg-[var(--divider-hairline)]" aria-hidden="true" />

      {/* Appearance Theme */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
            {dict.settings.themeLabel}
          </span>
          <span className="text-[12.5px] text-[var(--ink-muted)]">{dict.settings.themeHint}</span>
        </div>
        <div className="liquid-track relative grid grid-cols-2 p-1 rounded-2xl">
          <span
            aria-hidden="true"
            className="liquid-thumb absolute top-1 bottom-1 left-1 rounded-xl pointer-events-none"
            style={{
              width: 'calc((100% - 8px) / 2)',
              transform: `translate3d(${preferences.theme === 'dark' ? 100 : 0}%, 0, 0)`,
            }}
          />
          {themes.map((item) => {
            const active = preferences.theme === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (!active) {
                    triggerHaptic('selection');
                    setTheme(item.value);
                  }
                }}
                className={`relative z-10 min-h-[42px] px-3 text-[13.5px] font-semibold rounded-xl transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pronunciation Accent (shown on main app Settings) */}
      {showAccount && (
        <>
          <div className="h-px bg-[var(--divider-hairline)]" aria-hidden="true" />

          <div className="flex items-center justify-between gap-4">
            <span className="text-[14.5px] font-medium text-[var(--ink-primary)]">
              {dict.settings.accentLabel}
            </span>
            <div className="liquid-track relative inline-grid grid-cols-2 p-1 rounded-xl shrink-0">
              <span
                aria-hidden="true"
                className="liquid-thumb absolute top-1 bottom-1 left-1 rounded-lg pointer-events-none"
                style={{
                  width: 'calc((100% - 8px) / 2)',
                  transform: `translate3d(${preferences.accent === 'en-US' ? 100 : 0}%, 0, 0)`,
                }}
              />
              {accents.map((item) => {
                const active = preferences.accent === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (!active) {
                        triggerHaptic('selection');
                        setAccent(item.value);
                      }
                    }}
                    className={`relative z-10 min-w-[48px] min-h-[34px] px-2.5 text-[12.5px] font-semibold rounded-lg transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-[var(--ink-primary)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-[14.5px] font-medium text-[var(--ink-primary)]">
              {dict.settings.dailyGoalLabel}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <LiquidButton
                variant="glass"
                haptic="selection"
                aria-label="-5"
                onClick={() => setDailyGoalReviews(preferences.dailyGoalReviews - 5)}
                className="h-9 w-9 rounded-full p-0"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </LiquidButton>
              <span className="min-w-[38px] text-center font-display text-[15px] font-bold tabular-nums text-[var(--ink-primary)]">
                {preferences.dailyGoalReviews}
              </span>
              <LiquidButton
                variant="glass"
                haptic="selection"
                aria-label="+5"
                onClick={() => setDailyGoalReviews(preferences.dailyGoalReviews + 5)}
                className="h-9 w-9 rounded-full p-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </LiquidButton>
            </div>
          </div>
        </>
      )}

      {(() => {
        const supportsHaptics =
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function' &&
          (navigator.maxTouchPoints > 0 ||
            (typeof window !== 'undefined' &&
              typeof window.matchMedia === 'function' &&
              window.matchMedia('(pointer: coarse)').matches));
        if (!supportsHaptics) return null;
        return (
          <>
            <div className="h-px bg-[var(--divider-hairline)]" aria-hidden="true" />
            <LiquidToggle
              id="haptics-toggle"
              label={dict.settings.hapticsLabel}
              hint={dict.settings.hapticsHint}
              checked={preferences.hapticsEnabled}
              onChange={toggleHaptics}
            />
          </>
        );
      })()}

      <div className="h-px bg-[var(--divider-hairline)]" aria-hidden="true" />

      {/* In-App Update System (Auto + 1-Tap Manual Update) */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
            {updateCopy.sectionTitle}
          </span>
          <span className="font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
            {updateState.currentBuildId === 'dev-live' ? 'dev' : `v${updateState.currentBuildId}`}
          </span>
        </div>

        <LiquidToggle
          id="auto-update-toggle"
          label={updateCopy.autoTitle}
          hint={updateCopy.autoHint}
          checked={updateState.autoUpdateEnabled}
          onChange={(next) => setAutoUpdateEnabled(next)}
        />

        {updateState.updateAvailable ? (
          <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/35 p-3 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-primary)]">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
              <span>{updateCopy.availableHint}</span>
            </div>
            <LiquidButton
              variant="primary"
              haptic="medium"
              disabled={updateState.updating}
              onClick={() => {
                triggerHaptic('success');
                void applyAppUpdate();
              }}
              className="h-11 w-full rounded-2xl text-[13.5px] font-semibold"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${updateState.updating ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{updateState.updating ? updateCopy.updatingBtn : updateCopy.installNowBtn}</span>
            </LiquidButton>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <LiquidButton
              variant="glass"
              haptic="selection"
              disabled={updateState.checking || updateState.updating}
              onClick={() => {
                triggerHaptic('selection');
                void checkForAppUpdates({ allowAutoApply: false });
              }}
              className="h-11 w-full rounded-2xl text-[13px] font-semibold"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${updateState.checking ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {updateState.checking ? updateCopy.checkingBtn : updateCopy.checkBtn}
              </span>
            </LiquidButton>
            <LiquidButton
              variant="glass"
              haptic="medium"
              disabled={updateState.updating}
              onClick={() => {
                triggerHaptic('medium');
                void applyAppUpdate();
              }}
              className="h-10 w-full rounded-2xl text-[12.5px] font-medium text-[var(--ink-secondary)]"
            >
              <span>{updateCopy.forceRefresh}</span>
            </LiquidButton>
            {updateState.checkStatus === 'up_to_date' && (
              <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{updateCopy.upToDate}</span>
              </p>
            )}
          </div>
        )}
      </div>

      <PWAInstallButton />

      {/* Account Summary & Sign Out */}
      {showAccount && user && (
        <>
          <div className="h-px bg-[var(--divider-hairline)]" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] text-[var(--ink-muted)]">
                {dict.settings.accountLabel}
              </span>
              <span className="text-[14.5px] font-semibold text-[var(--ink-primary)] truncate">
                {user.isGuest ? dict.settings.guestLabel : user.displayName}
              </span>
              {user.email && (
                <span className="text-[12.5px] text-[var(--ink-muted)] truncate">{user.email}</span>
              )}
            </div>
            <LiquidButton
              variant="glass"
              haptic="medium"
              onClick={() => {
                void signOut();
                onAfterSignOut?.();
              }}
              className="h-11 px-4 rounded-2xl text-[13.5px] font-medium shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{dict.settings.signOut}</span>
            </LiquidButton>
          </div>
        </>
      )}
    </div>
  );
}
