interface GoalRingProps {
  percent: number;
  done?: boolean;
  size?: number;
  label?: string;
}

export function GoalRing({ percent, done = false, size = 84, label }: GoalRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="var(--divider-hairline)"
          strokeWidth="7"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={done ? '#10b981' : 'var(--accent-primary)'}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 420ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <span className="absolute font-display text-[17px] font-bold tabular-nums text-[var(--ink-primary)]">
        {clamped}%
      </span>
    </div>
  );
}
