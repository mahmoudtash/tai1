import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { translations, languages } from '../translations';
import type { Language } from '../types';

type LanguageContextType = {
  language: string;
  setLanguage: (language: string) => void;
  t: (key: string) => string;
  languages: Language[];
  currentLanguage: Language;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const getInitialLanguage = (): string => {
    const savedLang = localStorage.getItem('language');
    if (savedLang) {
        try {
            const parsedLang = JSON.parse(savedLang);
            if (typeof parsedLang === 'string' && languages.some(l => l.code === parsedLang)) {
                return parsedLang;
            }
        } catch (e) {
             // Fallback if parsing fails
        }
    }
    const browserLang = navigator.language.split('-')[0];
    return languages.some(l => l.code === browserLang) ? browserLang : 'en';
};

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useLocalStorage<string>('language', getInitialLanguage);

  const t = useMemo(() => (key: string): string => {
    const langDict = translations[language as keyof typeof translations] || translations.en;
    return langDict[key as keyof typeof langDict] || key;
  }, [language]);

  const currentLanguage = useMemo(() => {
    return languages.find(lang => lang.code === language) || languages[0];
  }, [language]);
  
  const value = {
    language,
    setLanguage,
    t,
    languages,
    currentLanguage,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};