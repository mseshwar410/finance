import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const { t, i18n } = useTranslation();
  const [language, setLanguage] = useState(i18n.language || 'en');
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    // Keep internal language state in sync with i18n
    if (i18n.language && i18n.language !== language) {
      setLanguage(i18n.language);
    }
  }, [i18n.language]);

  const toggleLanguage = () => {
    const nextLang = language.startsWith('en') ? 'ta' : 'en';
    setIsTransitioning(true);
    i18n.changeLanguage(nextLang).then(() => {
      setLanguage(nextLang);
      setTimeout(() => setIsTransitioning(false), 300);
    });
  };

  const setEnglish = () => {
    setIsTransitioning(true);
    i18n.changeLanguage('en').then(() => {
      setLanguage('en');
      setTimeout(() => setIsTransitioning(false), 300);
    });
  };

  const setTamil = () => {
    setIsTransitioning(true);
    i18n.changeLanguage('ta').then(() => {
      setLanguage('ta');
      setTimeout(() => setIsTransitioning(false), 300);
    });
  };

  const value = {
    language: language.startsWith('ta') ? 'ta' : 'en', // keep compatible with 'ta'/'en' checks
    toggleLanguage,
    setEnglish,
    setTamil,
    t,
    isTransitioning
  };

  return (
    <LanguageContext.Provider value={value}>
      <div className={`transition-all duration-300 ${isTransitioning ? 'opacity-95' : 'opacity-100'}`}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
};