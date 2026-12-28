import { useState } from 'react';
import { Check, Settings } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import DARK_BACKDROP from '../../assets/images/aura_glass_backdrop_dark_1797786370589.jpg';
import LIGHT_BACKDROP from '../../assets/images/aura_glass_backdrop_light_1797786372204.jpg';
import EDITORIAL_IMAGE from '../../assets/images/aura_editorial_study_glass_1797786374183.jpg';
import { AuraDynamicIsland } from '../components/AuraDynamicIsland';
import { AuthCard } from '../components/AuthCard';
import { LiquidButton } from '../components/LiquidButton';
import { SettingsSheet } from '../components/SettingsSheet';
import { ThemeToggle } from '../components/ThemeToggle';
import { useI18n } from '../i18n';

export function AuthScreen() {
  const { preferences, toggleTheme, continueAsGuest } = useAuth();
  const { dict } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isDark = preferences.theme === 'dark';

  return (
    <div className="relative isolate min-h-dvh w-full flex flex-col items-center justify-center overflow-x-clip">
      {/* Full-viewport atmospheric optical glass backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden">
        <img
          src={LIGHT_BACKDROP}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            isDark ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <img
          src={DARK_BACKDROP}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            isDark ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: 'var(--canvas-scrim)' }}
        />
      </div>

      {/* Soft top edge scrim so translucent iOS status bar stays crisp */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-[5] pointer-events-none h-[calc(max(env(safe-area-inset-top),44px)+18px)] bg-gradient-to-b from-slate-950/32 via-slate-950/10 to-transparent dark:from-black/45 dark:via-black/15"
      />

      <AuraDynamicIsland
        isSignedIn={false}
        onContinueGuest={() => {
          continueAsGuest();
        }}
      />

      {/* Responsive App Container (mobile 402px column -> balanced desktop showcase) */}
      <div className="relative z-10 w-full max-w-[420px] lg:max-w-[980px] min-h-dvh flex flex-col justify-between px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top),10px)+48px)] pb-[max(env(safe-area-inset-bottom),24px)]">
        {/* Compact Top Bar: Brand + Theme + Settings */}
        <header className="w-full flex items-center justify-between gap-2 py-2">
          <span className="font-display text-[17px] font-extrabold tracking-[-0.025em] text-[var(--ink-primary)] whitespace-nowrap shrink-0">
            {dict.brand.name}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle theme={preferences.theme} onToggle={toggleTheme} />
            <LiquidButton
              variant="glass"
              haptic="selection"
              aria-label={dict.dashboard.openSettings}
              title={dict.dashboard.openSettings}
              onClick={() => setSettingsOpen(true)}
              className="h-11 w-11 rounded-full p-0"
            >
              <Settings className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
            </LiquidButton>
          </div>
        </header>

        {/* Auth Form + Desktop Editorial Showcase */}
        <main className="w-full flex-1 flex items-center py-4 lg:py-8">
          <div className="w-full grid grid-cols-1 lg:grid-cols-[1.05fr_430px] items-center gap-8 lg:gap-12">
            <section className="hidden lg:flex flex-col gap-6 pr-2">
              <div className="flex flex-col gap-3">
                <h1 className="font-display text-[36px] xl:text-[40px] font-extrabold tracking-[-0.03em] leading-[1.12] text-[var(--ink-primary)] [text-wrap:balance]">
                  {dict.hero.headline}
                </h1>
                <p className="text-[16px] leading-[1.55] text-[var(--ink-secondary)] max-w-[460px]">
                  {dict.hero.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 max-w-[460px]">
                {dict.hero.capabilities.map((cap) => (
                  <div
                    key={cap}
                    className="liquid-glass-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5"
                  >
                    <span className="h-6 w-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--ink-primary)] leading-tight">
                      {cap}
                    </span>
                  </div>
                ))}
              </div>

              <div className="liquid-glass-panel rounded-[28px] p-2.5 max-w-[460px] overflow-hidden">
                <img
                  src={EDITORIAL_IMAGE}
                  alt={dict.hero.imageAlt}
                  className="w-full h-[180px] object-cover rounded-[20px]"
                />
              </div>
            </section>

            <section className="glass-stage-rise w-full max-w-[430px] mx-auto lg:mx-0">
              <AuthCard />
            </section>
          </div>
        </main>
      </div>

      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
