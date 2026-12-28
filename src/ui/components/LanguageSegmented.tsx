import type { UiLanguage } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { useI18n } from '../i18n';
import { SUPPORTED_LANGUAGES } from '../i18n/types';

interface LanguageSegmentedProps {
  value: UiLanguage;
  onChange: (language: UiLanguage) => void;
  fullWidth?: boolean;
}

export function LanguageSegmented({
  value,
  onChange,
  fullWidth = false,
}: LanguageSegmentedProps) {
  const { dict } = useI18n();
  const activeIndex = Math.max(0, SUPPORTED_LANGUAGES.indexOf(value));

  return (
    <div
      role="group"
      aria-label={dict.langSwitcher.ariaLabel}
      className={`liquid-track relative grid grid-cols-3 p-1 rounded-2xl shrink-0 ${
        fullWidth ? 'w-full' : 'inline-grid'
      }`}
    >
      <span
        aria-hidden="true"
        className="liquid-thumb absolute top-1 bottom-1 left-1 rounded-xl pointer-events-none"
        style={{
          width: 'calc((100% - 8px) / 3)',
          transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
        }}
      />
      {SUPPORTED_LANGUAGES.map((lang) => {
        const isActive = value === lang;
        return (
          <button
            key={lang}
            type="button"
            aria-pressed={isActive}
            aria-label={dict.langSwitcher[lang]}
            onClick={() => {
              if (lang !== value) {
                triggerHaptic('selection');
                onChange(lang);
              }
            }}
            className={`relative z-10 min-h-[42px] px-2 text-[13px] font-semibold rounded-xl transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] ${
              isActive
                ? 'text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {fullWidth ? dict.langSwitcher[lang] : lang.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
