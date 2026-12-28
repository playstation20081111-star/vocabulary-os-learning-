import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../app/AuthContext';
import { useProgress } from '../../app/ProgressContext';
import { useVocabulary } from '../../app/VocabularyContext';
import { TOTAL_ECOSYSTEM_LESSONS, type AppRoute, type TodayStatsSnapshot } from '../../contracts/models';
import DARK_BACKDROP from '../../assets/images/aura_glass_backdrop_dark_1797786370589.jpg';
import LIGHT_BACKDROP from '../../assets/images/aura_glass_backdrop_light_1797786372204.jpg';
import { DashboardScreen, type PendingSectionKey } from '../screens/DashboardScreen';
import { ExamsScreen } from '../screens/ExamsScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { StudyScreen } from '../screens/StudyScreen';
import { AdminDashboardSheet } from './AdminDashboardSheet';
import { AuraDynamicIsland } from './AuraDynamicIsland';
import { BottomTabBar } from './BottomTabBar';
import { ScreenSwitcherSheet } from './ScreenSwitcherSheet';

const VALID_ROUTES: AppRoute[] = ['dashboard', 'library', 'study', 'exams', 'profile', 'settings'];

function isAdminHash(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hash.replace(/^#\/?/, '').trim() === 'admin';
}

function parseRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (raw === 'nmt') return 'exams';
  if (raw === 'admin') return 'profile';
  return VALID_ROUTES.includes(raw as AppRoute) ? (raw as AppRoute) : 'dashboard';
}

export function AppShell() {
  const { preferences, justRegistered, clearJustRegistered } = useAuth();
  const {
    completedUnitIds,
    xp,
    streakDays,
    todayReviews,
    todayMinutes,
    todayAccuracyPercent,
    dismissOnboarding,
  } = useProgress();
  const { dueCount } = useVocabulary();

  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  const [reviewLaunchKey, setReviewLaunchKey] = useState(0);
  const [autoStartReview, setAutoStartReview] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [manualOnboardingOpen, setManualOnboardingOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() => isAdminHash());

  const isDark = preferences.theme === 'dark';
  const showingOnboarding = justRegistered || manualOnboardingOpen;

  const stats: TodayStatsSnapshot = {
    completedReviews: todayReviews,
    dueCount,
    minutesStudied: todayMinutes,
    accuracyPercent: todayAccuracyPercent,
    streakDays,
    completedUnits: completedUnitIds.length,
    totalUnits: TOTAL_ECOSYSTEM_LESSONS,
  };

  const navigate = useCallback((next: AppRoute, options?: { startReview?: boolean }) => {
    setRoute(next);
    if (next === 'study' && options?.startReview) {
      setAutoStartReview(true);
      setReviewLaunchKey((k) => k + 1);
    } else if (next !== 'study') {
      setAutoStartReview(false);
    }
    if (typeof window !== 'undefined') {
      const targetHash = `#${next}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0 });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.location.hash || window.location.hash === '#nmt') {
      window.history.replaceState(null, '', `#${parseRouteFromHash()}`);
    }
    const handleHistoryChange = () => {
      setAdminOpen(isAdminHash());
      const next = parseRouteFromHash();
      setRoute(next);
      if (next !== 'study') {
        setAutoStartReview(false);
      }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', handleHistoryChange);
    window.addEventListener('popstate', handleHistoryChange);
    return () => {
      window.removeEventListener('hashchange', handleHistoryChange);
      window.removeEventListener('popstate', handleHistoryChange);
    };
  }, []);

  const handleDashboardSection = useCallback(
    (section: PendingSectionKey) => {
      if (section === 'library') {
        navigate('library');
        return;
      }
      if (section === 'nmt') {
        navigate('exams');
        return;
      }
      if (section === 'review') {
        navigate('study', { startReview: true });
        return;
      }
      navigate('study');
    },
    [navigate]
  );

  const handleOnboardingComplete = useCallback(() => {
    clearJustRegistered();
    setManualOnboardingOpen(false);
    navigate('dashboard');
  }, [clearJustRegistered, navigate]);

  const handleOnboardingSkip = useCallback(() => {
    dismissOnboarding();
    clearJustRegistered();
    setManualOnboardingOpen(false);
    navigate('dashboard');
  }, [dismissOnboarding, clearJustRegistered, navigate]);

  return (
    <div className="relative isolate min-h-dvh w-full flex flex-col items-center overflow-x-clip">
      {/* Shared full-viewport atmospheric optical glass backdrop */}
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

      {/* Soft top edge scrim for translucent iOS status bar legibility */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-[5] pointer-events-none h-[calc(max(env(safe-area-inset-top),44px)+18px)] bg-gradient-to-b from-slate-950/32 via-slate-950/10 to-transparent dark:from-black/45 dark:via-black/15"
      />

      <AuraDynamicIsland
        isSignedIn
        streakDays={streakDays}
        xp={xp}
        todayReviews={todayReviews}
        dailyGoal={preferences.dailyGoalReviews}
        dueCount={dueCount}
        onNavigate={navigate}
      />

      {/* Responsive App Workspace (402px on iPhone -> 900px on Desktop) */}
      <main className="relative z-10 w-full max-w-[402px] sm:max-w-[560px] md:max-w-[740px] lg:max-w-[900px] min-h-dvh flex flex-col px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top),10px)+48px)]">
        {showingOnboarding ? (
          <OnboardingScreen
            onComplete={handleOnboardingComplete}
            onSkip={handleOnboardingSkip}
          />
        ) : route === 'settings' ? (
          <SettingsScreen
            onBack={() => navigate('profile')}
            onOpenSwitcher={() => setSwitcherOpen(true)}
          />
        ) : route === 'profile' ? (
          <ProfileScreen
            onBack={() => navigate('dashboard')}
            onOpenSwitcher={() => setSwitcherOpen(true)}
            onOpenSettings={() => navigate('settings')}
            onRetakeSurvey={() => setManualOnboardingOpen(true)}
          />
        ) : route === 'library' ? (
          <LibraryScreen
            onBack={() => navigate('dashboard')}
            onOpenSwitcher={() => setSwitcherOpen(true)}
          />
        ) : route === 'study' ? (
          <StudyScreen
            key={`study-${reviewLaunchKey}`}
            autoStartReview={autoStartReview}
            onBack={() => navigate('dashboard')}
            onOpenSwitcher={() => setSwitcherOpen(true)}
            onNavigate={(target) => navigate(target)}
          />
        ) : route === 'exams' ? (
          <ExamsScreen
            onBack={() => navigate('dashboard')}
            onOpenSwitcher={() => setSwitcherOpen(true)}
          />
        ) : (
          <DashboardScreen
            stats={stats}
            onOpenProfile={() => navigate('profile')}
            onOpenSwitcher={() => setSwitcherOpen(true)}
            onSelectSection={handleDashboardSection}
          />
        )}
      </main>

      {!showingOnboarding && (
        <>
          {/* Floating iOS 26 Liquid Glass Bottom Tab Bar */}
          <BottomTabBar activeRoute={route} onSelect={(next) => navigate(next)} />

          {/* 1-Tap Quick Screen Switcher Sheet */}
          <ScreenSwitcherSheet
            open={switcherOpen}
            activeRoute={route}
            onClose={() => setSwitcherOpen(false)}
            onSelectRoute={(next) => navigate(next)}
          />

          <AdminDashboardSheet
            open={adminOpen}
            onClose={() => {
              setAdminOpen(false);
              if (isAdminHash()) {
                window.history.replaceState(null, '', '#profile');
              }
            }}
          />
        </>
      )}
    </div>
  );
}
