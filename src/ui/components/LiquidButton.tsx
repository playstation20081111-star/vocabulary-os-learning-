import React, { useCallback, useRef, useState } from 'react';
import { triggerHaptic, type HapticPattern } from '../../utils/haptics';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

export interface LiquidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'subtle';
  haptic?: HapticPattern | false;
}

export function LiquidButton({
  variant = 'glass',
  haptic = 'light',
  className = '',
  onPointerDown,
  onClick,
  disabled,
  children,
  type = 'button',
  ...rest
}: LiquidButtonProps) {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const nextIdRef = useRef(0);

  const spawnRipple = useCallback(
    (clientX: number, clientY: number, currentTarget: HTMLButtonElement) => {
      const rect = currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 0.9;
      const x = clientX > 0 ? clientX - rect.left : rect.width / 2;
      const y = clientY > 0 ? clientY - rect.top : rect.height / 2;
      const id = (nextIdRef.current += 1);

      setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 540);
    },
    []
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (!disabled) {
        spawnRipple(event.clientX, event.clientY, event.currentTarget);
        if (haptic !== false) {
          triggerHaptic(haptic);
        }
      }
      onPointerDown?.(event);
    },
    [disabled, haptic, onPointerDown, spawnRipple]
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      // Trigger ripple + haptic when activated via keyboard Enter/Space
      if (!disabled && event.detail === 0) {
        spawnRipple(0, 0, event.currentTarget);
        if (haptic !== false) {
          triggerHaptic(haptic);
        }
      }
      onClick?.(event);
    },
    [disabled, haptic, onClick, spawnRipple]
  );

  const variantClass =
    variant === 'primary'
      ? 'liquid-btn-primary'
      : variant === 'subtle'
      ? 'liquid-btn-subtle'
      : 'liquid-btn-glass';

  const rippleBg =
    variant === 'primary' ? 'var(--ripple-color)' : 'var(--ripple-color-dark)';

  return (
    <button
      type={type}
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={`liquid-btn ${variantClass} inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      {children}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          aria-hidden="true"
          className="liquid-ripple"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
            backgroundColor: rippleBg,
          }}
        />
      ))}
    </button>
  );
}
