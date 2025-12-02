import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Check localStorage for saved theme, default to light mode
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme');
      // Check system preference if no saved theme
      if (!savedTheme) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      return savedTheme === 'dark';
    }
    return false;
  });

  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    // Save to localStorage
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');

    // Apply theme to document
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Add transition class for smooth theme switching
    setIsTransitioning(true);
    const timer = setTimeout(() => setIsTransitioning(false), 300);

    return () => clearTimeout(timer);
  }, [isDarkMode]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      // Only auto-switch if no manual preference is saved
      const savedTheme = localStorage.getItem('theme');
      if (!savedTheme) {
        setIsDarkMode(e.matches);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(prevMode => !prevMode);
  };

  const setLightMode = () => setIsDarkMode(false);
  const setDarkMode = () => setIsDarkMode(true);

  const value = {
    isDarkMode,
    toggleTheme,
    setLightMode,
    setDarkMode,
    isTransitioning
  };

  return (
    <ThemeContext.Provider value={value}>
      <div className={`transition-all duration-300 ${isTransitioning ? 'opacity-95' : 'opacity-100'}`}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
};