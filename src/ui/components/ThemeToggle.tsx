import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../../contracts/models';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const { dict } = useI18n();
  const isDark = theme === 'dark';

  return (
    <LiquidButton
      variant="glass"
      haptic="selection"
      onClick={onToggle}
      aria-label={isDark ? dict.theme.toLight : dict.theme.toDark}
      title={isDark ? dict.theme.toLight : dict.theme.toDark}
      className="h-11 w-11 rounded-full p-0"
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
      )}
    </LiquidButton>
  );
}
