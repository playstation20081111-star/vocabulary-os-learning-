import { X } from 'lucide-react';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';
import { SettingsPanel } from './SettingsPanel';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const { dict } = useI18n();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/38 backdrop-blur-[6px] p-3 sm:p-6 pb-[max(env(safe-area-inset-bottom),16px)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass-panel glass-swap-in w-full max-w-[402px] sm:max-w-[480px] max-h-[88dvh] overflow-y-auto overscroll-contain rounded-[32px] p-5 sm:p-6 flex flex-col gap-4">
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto h-1.5 w-10 rounded-full bg-[var(--divider-hairline)] shrink-0"
        />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="settings-sheet-title"
            className="font-display text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            {dict.settings.title}
          </h2>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.settings.close}
            onClick={onClose}
            className="h-10 w-10 rounded-full p-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
        </div>

        <SettingsPanel showAccount={false} />
      </div>
    </div>
  );
}
