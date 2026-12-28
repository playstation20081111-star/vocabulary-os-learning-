import { BookOpen, GraduationCap, Home, Layers, User } from 'lucide-react';
import type { AppRoute } from '../../contracts/models';
import { triggerHaptic } from '../../utils/haptics';
import { useI18n } from '../i18n';

interface BottomTabBarProps {
  activeRoute: AppRoute;
  onSelect: (route: AppRoute) => void;
}

const TAB_ITEMS: { route: AppRoute; Icon: typeof Home }[] = [
  { route: 'dashboard', Icon: Home },
  { route: 'library', Icon: BookOpen },
  { route: 'study', Icon: Layers },
  { route: 'exams', Icon: GraduationCap },
  { route: 'profile', Icon: User },
];

export function BottomTabBar({ activeRoute, onSelect }: BottomTabBarProps) {
  const { dict } = useI18n();
  const matchedIndex = TAB_ITEMS.findIndex((item) => item.route === activeRoute);
  const activeIndex = matchedIndex >= 0 ? matchedIndex : 4; // highlight Profile when inside Settings

  return (
    <nav
      aria-label={dict.nav.ariaLabel}
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none px-3 pb-[max(env(safe-area-inset-bottom),14px)]"
    >
      <div className="pointer-events-auto w-full max-w-[386px] sm:max-w-[520px] rounded-[28px] p-1.5 bg-white/95 dark:bg-[#0e1727]/95 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        <div className="relative grid grid-cols-5 w-full">
          <span
            aria-hidden="true"
            className="liquid-thumb absolute top-0 bottom-0 left-0 rounded-[22px] pointer-events-none"
            style={{
              width: '20%',
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
          />
          {TAB_ITEMS.map(({ route, Icon }) => {
            const isActive =
              activeRoute === route || (route === 'profile' && activeRoute === 'settings');
            return (
              <button
                key={route}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic('selection');
                  if (!isActive) {
                    onSelect(route);
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className={`relative z-10 min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-[22px] px-0.5 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] ${
                  isActive
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon
                  className="w-[20px] h-[20px] shrink-0"
                  strokeWidth={isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
                <span className="text-[9.5px] font-semibold tracking-[-0.015em] whitespace-nowrap truncate max-w-full px-0.5">
                  {dict.nav[route]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
