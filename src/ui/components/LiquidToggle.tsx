import { triggerHaptic } from '../../utils/haptics';

interface LiquidToggleProps {
  id?: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function LiquidToggle({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled = false,
}: LiquidToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="flex flex-col gap-0.5 min-w-0">
        <label htmlFor={id} className="text-[14.5px] font-medium text-[var(--ink-primary)]">
          {label}
        </label>
        {hint && <span className="text-[12.5px] text-[var(--ink-muted)] leading-[1.35]">{hint}</span>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          triggerHaptic('selection');
          onChange(!checked);
        }}
        className={`relative h-[31px] w-[52px] rounded-full p-[3px] shrink-0 cursor-pointer transition-colors duration-200 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
          checked
            ? 'bg-[var(--accent-primary)] border-transparent'
            : 'bg-[var(--divider-hairline)] border-[var(--glass-border)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="block h-[23px] w-[23px] rounded-full bg-white shadow-[0_2px_6px_rgba(15,23,42,0.22)] transition-transform duration-200"
          style={{
            transform: checked ? 'translate3d(21px, 0, 0)' : 'translate3d(0, 0, 0)',
            transitionTimingFunction: 'var(--ease-spring)',
          }}
        />
      </button>
    </div>
  );
}
