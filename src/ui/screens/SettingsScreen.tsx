import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { LiquidButton } from '../components/LiquidButton';
import { SettingsPanel } from '../components/SettingsPanel';
import { useI18n } from '../i18n';

interface SettingsScreenProps {
  onBack: () => void;
  onOpenSwitcher: () => void;
}

export function SettingsScreen({ onBack, onOpenSwitcher }: SettingsScreenProps) {
  const { dict } = useI18n();

  return (
    <div className="glass-stage-rise w-full flex flex-col gap-5 pb-28">
      <header className="w-full flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.nav.backToHome}
            title={dict.nav.backToHome}
            onClick={onBack}
            className="h-11 w-11 rounded-full p-0 shrink-0"
          >
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
          <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] truncate">
            {dict.settings.title}
          </h1>
        </div>

        <LiquidButton
          variant="glass"
          haptic="light"
          aria-label={dict.nav.openSwitcher}
          title={dict.nav.openSwitcher}
          onClick={onOpenSwitcher}
          className="h-11 w-11 rounded-full p-0 shrink-0"
        >
          <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
        </LiquidButton>
      </header>

      <section className="liquid-glass-panel rounded-[30px] p-5">
        <SettingsPanel showAccount />
      </section>
    </div>
  );
}
