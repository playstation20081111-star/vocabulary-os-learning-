import React, { createContext, useContext, useMemo } from 'react';
import type { UiLanguage } from '../../contracts/models';
import { en } from './en';
import { ru } from './ru';
import { uk } from './uk';
import type { AuthDictionary } from './types';

const DICTIONARIES: Record<UiLanguage, AuthDictionary> = {
  ru,
  uk,
  en,
};

interface I18nContextValue {
  language: UiLanguage;
  dict: AuthDictionary;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'ru',
  dict: ru,
});

export function I18nProvider({
  language,
  children,
}: {
  language: UiLanguage;
  children: React.ReactNode;
}) {
  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      dict: DICTIONARIES[language] ?? ru,
    }),
    [language]
  );

  return React.createElement(I18nContext.Provider, { value }, children);
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function getDictionary(language: UiLanguage): AuthDictionary {
  return DICTIONARIES[language] ?? ru;
}
