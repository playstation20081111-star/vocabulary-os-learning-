import type { AuthFieldErrorCode, UiLanguage } from '../../contracts/models';

export interface AuthDictionary {
  brand: {
    name: string;
    shortName: string;
  };
  langSwitcher: {
    ariaLabel: string;
    ru: string;
    uk: string;
    en: string;
  };
  theme: {
    toLight: string;
    toDark: string;
    light: string;
    dark: string;
  };
  feedback: {
    hapticsOn: string;
    hapticsOff: string;
    toggleLabel: string;
  };
  nav: {
    dashboard: string;
    library: string;
    study: string;
    exams: string;
    profile: string;
    nmt: string;
    settings: string;
    ariaLabel: string;
    backToHome: string;
    openSwitcher: string;
    switcherTitle: string;
    readyLabel: string;
    upcomingLabel: string;
    upcomingBody: string;
    goHome: string;
    goLibrary: string;
  };
  dashboard: {
    greeting: string;
    greetingFirst: string;
    guestName: string;
    openSettings: string;
    continueTitle: string;
    startLesson: string;
    streakLabel: string;
    daysShort: string;
    lessonsShort: string;
    courseMeta: string;
    goalLabel: string;
    todayTitle: string;
    dueNow: string;
    minutes: string;
    accuracy: string;
    quickTitle: string;
    libraryTitle: string;
    libraryDesc: string;
    studyTitle: string;
    studyDesc: string;
    reviewTitle: string;
    reviewDesc: string;
    examsTitle: string;
    examsDesc: string;
    nextScreenTitle: string;
    nextScreenBody: string;
    nextScreenClose: string;
    stepPendingTag: string;
    screenNames: {
      course: string;
      library: string;
      study: string;
      review: string;
      nmt: string;
    };
  };
  settings: {
    title: string;
    close: string;
    languageLabel: string;
    languageHint: string;
    themeLabel: string;
    themeHint: string;
    accentLabel: string;
    accentUk: string;
    accentUs: string;
    hapticsLabel: string;
    hapticsHint: string;
    dailyGoalLabel: string;
    accountLabel: string;
    guestLabel: string;
    signOut: string;
  };
  library: {
    title: string;
    countLabel: string;
    searchPlaceholder: string;
    clearSearch: string;
    filterButton: string;
    filterTitle: string;
    resetFilters: string;
    all: string;
    cefrLabel: string;
    kindLabel: string;
    addWord: string;
    editWord: string;
    saveWord: string;
    deleteWord: string;
    confirmDelete: string;
    cancel: string;
    speak: string;
    speechUnavailable: string;
    emptyTitle: string;
    emptyAction: string;
    statuses: {
      new: string;
      learning: string;
      review: string;
      mastered: string;
    };
    kinds: {
      word: string;
      phrasal_verb: string;
      idiom: string;
      collocation: string;
      sentence: string;
    };
    fields: {
      english: string;
      englishPlaceholder: string;
      ru: string;
      ruPlaceholder: string;
      uk: string;
      ukPlaceholder: string;
      ipa: string;
      ipaPlaceholder: string;
      example: string;
      examplePlaceholder: string;
      status: string;
    };
    errors: {
      english_required: string;
      translation_required: string;
    };
  };
  hero: {
    kicker: string;
    headline: string;
    subtitle: string;
    capabilities: [string, string, string, string];
    imageAlt: string;
    stepNote: string;
  };
  tabs: {
    signin: string;
    signup: string;
    reset: string;
    ariaLabel: string;
  };
  header: {
    signinTitle: string;
    signinSubtitle: string;
    signupTitle: string;
    signupSubtitle: string;
    resetTitle: string;
    resetSubtitle: string;
  };
  providers: {
    googleButton: string;
    appleButton: string;
    orDivider: string;
    oauthPendingNotice: string;
  };
  fields: {
    displayNameLabel: string;
    displayNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    passwordPlaceholderSignin: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    strengthTitle: string;
    strengthLevels: {
      empty: string;
      weak: string;
      fair: string;
      good: string;
      strong: string;
    };
  };
  actions: {
    forgotPassword: string;
    submitSignIn: string;
    submitSignUp: string;
    submitReset: string;
    submitting: string;
    continueAsGuest: string;
    backToSignIn: string;
  };
  notices: {
    resetSent: string;
    accountCreated: string;
    signedIn: string;
    guestEntered: string;
    offlineFootnote: string;
    demoAccountHint: string;
  };
  errors: Record<AuthFieldErrorCode, string>;
  sessionGate: {
    kicker: string;
    title: string;
    guestTitle: string;
    subtitle: string;
    guestSubtitle: string;
    providerLabel: string;
    providerNames: {
      email: string;
      google: string;
      apple: string;
      guest: string;
    };
    emailLabel: string;
    languageLabel: string;
    modeLabel: string;
    modeOffline: string;
    modeLocalAccount: string;
    nextStepHeading: string;
    nextStepBody: string;
    signOutButton: string;
    editLanguageHint: string;
  };
  footer: {
    copyright: string;
    privacyNote: string;
    consentPrefix: string;
    termsLink: string;
    consentAnd: string;
    privacyLink: string;
  };
}

export const SUPPORTED_LANGUAGES: UiLanguage[] = ['ru', 'uk', 'en'];
