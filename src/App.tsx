import { AuthProvider, useAuth } from './app/AuthContext';
import { ProgressProvider } from './app/ProgressContext';
import { VocabularyProvider } from './app/VocabularyContext';
import { AppShell } from './ui/components/AppShell';
import { ErrorBoundary } from './ui/components/ErrorBoundary';
import { I18nProvider } from './ui/i18n';
import { AuthScreen } from './ui/screens/AuthScreen';

function AppContent() {
  const { user, preferences } = useAuth();

  return (
    <I18nProvider language={preferences.uiLanguage}>
      {user ? (
        <ProgressProvider userId={user.uid} isCloudUser={!user.isGuest}>
          <AppShell />
        </ProgressProvider>
      ) : (
        <AuthScreen />
      )}
    </I18nProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <VocabularyProvider>
          <AppContent />
        </VocabularyProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
