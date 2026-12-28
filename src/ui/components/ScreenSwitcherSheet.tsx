import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, GraduationCap, Home, Layers, Settings, User, X } from 'lucide-react';
import { TOTAL_ECOSYSTEM_LESSONS, type AppRoute } from '../../contracts/models';
import { useProgress } from '../../app/ProgressContext';
import { useVocabulary } from '../../app/VocabularyContext';
import { EXAM_VARIANTS } from '../../data/exams';
import { triggerHaptic } from '../../utils/haptics';
import { useI18n } from '../i18n';
import { LiquidButton } from './LiquidButton';

interface ScreenSwitcherSheetProps {
  open: boolean;
  activeRoute: AppRoute;
  onClose: () => void;
  onSelectRoute: (route: AppRoute) => void;
}

const ROUTES: { route: AppRoute; Icon: typeof Home }[] = [
  { route: 'dashboard', Icon: Home },
  { route: 'library', Icon: BookOpen },
  { route: 'study', Icon: Layers },
  { route: 'exams', Icon: GraduationCap },
  { route: 'profile', Icon: User },
  { route: 'settings', Icon: Settings },
];

export function ScreenSwitcherSheet({
  open,
  activeRoute,
  onClose,
  onSelectRoute,
}: ScreenSwitcherSheetProps) {
  const { dict } = useI18n();
  const { entries } = useVocabulary();
  const { completedUnitIds, examAttempts, profile } = useProgress();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const getSubtitle = (route: AppRoute): string => {
    if (route === 'library') return `${entries.length} ${dict.library.countLabel}`;
    if (route === 'study') return `A0 → C2 · ${completedUnitIds.length}/${TOTAL_ECOSYSTEM_LESSONS}`;
    if (route === 'exams') return `${EXAM_VARIANTS.length} · ${examAttempts.length}`;
    if (route === 'profile') {
      return profile.studyPlan
        ? `${profile.studyPlan.startLevel} → ${profile.studyPlan.targetLevel}`
        : dict.nav.readyLabel;
    }
    if (route === 'settings') return dict.settings.languageLabel;
    return dict.dashboard.todayTitle;
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="screen-switcher-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/42 backdrop-blur-[8px] p-3 sm:p-6 pb-[max(env(safe-area-inset-bottom),16px)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-swap-in w-full max-w-[402px] sm:max-w-[480px] max-h-[86dvh] overflow-y-auto rounded-[32px] p-5 flex flex-col gap-3.5 bg-white/92 dark:bg-[#141e30]/92 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)]">
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto h-1.5 w-10 rounded-full bg-[var(--divider-hairline)] shrink-0"
        />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="screen-switcher-title"
            className="font-display text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            {dict.nav.switcherTitle}
          </h2>
          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={dict.settings.close}
            onClick={onClose}
            className="h-10 w-10 rounded-full p-0 shrink-0"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </LiquidButton>
        </div>

        <nav aria-label={dict.nav.switcherTitle} className="flex flex-col gap-1.5">
          {ROUTES.map(({ route, Icon }) => {
            const isActive = activeRoute === route;
            return (
              <button
                key={route}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic('selection');
                  onSelectRoute(route);
                  onClose();
                }}
                className={`w-full min-h-[52px] rounded-[20px] px-3.5 py-2 flex items-center justify-between gap-3 border transition-all duration-150 cursor-pointer active:scale-[0.985] ${
                  isActive
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/35'
                    : 'bg-[var(--glass-bg-subtle)] border-[var(--divider-hairline)] hover:border-[var(--accent-primary)]/25'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--glass-bg-strong)] text-[var(--ink-primary)] border border-[var(--divider-hairline)]'
                    }`}
                  >
                    {route === 'profile' && profile.avatarDataUrl ? (
                      <img
                        src={profile.avatarDataUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
                    )}
                  </span>
                  <div className="flex flex-col items-start text-left min-w-0">
                    <span
                      className={`font-display text-[15px] font-bold leading-tight truncate ${
                        isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {dict.nav[route]}
                    </span>
                    <span className="text-[11.5px] text-[var(--ink-muted)] truncate tabular-nums">
                      {getSubtitle(route)}
                    </span>
                  </div>
                </div>

                {isActive && (
                  <Check
                    className="w-[18px] h-[18px] text-[var(--accent-primary)] shrink-0"
                    strokeWidth={2.4}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>,
    document.body
  );
}
