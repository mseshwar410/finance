import React, { createContext, useContext, useEffect, useState } from 'react';

// English translations
const enTranslations = {
  // Navigation
  dashboard: 'Dashboard',
  address: 'Address',
  account: 'Account',
  authorization: 'Authorization',
  'chit-fund': 'Chit Fund',
  expense: 'Expense',
  thittam: 'Thittam',
  report: 'Report',
  line: 'Line',
  group: 'Group',
  users: 'Users',

  // Dashboard
  'admin-dashboard': 'Admin Dashboard',
  'welcome-back': 'Welcome back',
  'today-collection-overview': 'Today\'s collection overview and analytics',
  'today-collection': 'Today\'s Collection',
  'cash-collection': 'Cash Collection',
  'upi-collection': 'UPI Collection',
  'cash-in-hand': 'Cash in Hand',
  'collection-trend': 'Collection Trend',
  'last-7-days': 'Last 7 days performance',
  'payment-methods': 'Payment Methods',
  'today-breakdown': 'Today\'s collection breakdown',
  'agent-cash-hand': 'Agent Cash in Hand',
  'current-holdings': 'Current cash holdings by field agents',
  'monthly-collection': 'Monthly Collection vs Target',
  'yearly-overview': 'Yearly performance overview',

  // Common
  customers: 'customers',
  'of-total': 'of total',
  active: 'Active',
  profile: 'Profile',
  settings: 'Settings',
  logout: 'Logout',
  agents: 'agents',

  // Time
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',

  january: 'January',
  february: 'February',
  march: 'March',
  april: 'April',
  may: 'May',
  june: 'June',
  july: 'July',
  august: 'August',
  september: 'September',
  october: 'October',
  november: 'November',
  december: 'December',

  // Topbar
  'updated': 'Updated',
  'switch-to-tamil': 'Switch to தமிழ்',
  'switch-to-english': 'Switch to English',
  'switch-to-dark': 'Switch to Dark Mode',
  'switch-to-light': 'Switch to Light Mode',
  'loan-manager': 'LoanManager',
};

// Tamil translations
const taTranslations = {
  // Navigation
  dashboard: 'டாஷ்போர்டு',
  address: 'முகவரி',
  account: 'கணக்கு',
  authorization: 'அங்கீகாரம்',
  'chit-fund': 'சிட் ஃபண்ட்',
  expense: 'செலவு',
  thittam: 'திட்டம்',
  report: 'அறிக்கை',
  line: 'வரி',
  group: 'குழு',
  users: 'பயனர்கள்',

  // Dashboard
  'admin-dashboard': 'நிர்வாக டாஷ்போர்டு',
  'welcome-back': 'மீண்டும் வருக',
  'today-collection-overview': 'இன்றைய சேகரிப்பு கண்ணோட்டம் மற்றும் பகுப்பாய்வு',
  'today-collection': 'இன்றைய சேகரிப்பு',
  'cash-collection': 'பணம் சேகரிப்பு',
  'upi-collection': 'யூபிஐ சேகரிப்பு',
  'cash-in-hand': 'கையில் பணம்',
  'collection-trend': 'சேகரிப்பு போக்கு',
  'last-7-days': 'கடந்த 7 நாட்கள் செயல்பாடு',
  'payment-methods': 'கட்டண முறைகள்',
  'today-breakdown': 'இன்றைய சேகரிப்பு முறிவு',
  'agent-cash-hand': 'முகவர் கையில் பணம்',
  'current-holdings': 'தற்போதைய பணம் வைத்திருப்புகள் முகவர்களால்',
  'monthly-collection': 'மாதாந்திர சேகரிப்பு vs இலக்கு',
  'yearly-overview': 'வருடாந்திர செயல்பாடு கண்ணோட்டம்',

  // Common
  customers: 'வாடிக்கையாளர்கள்',
  'of-total': 'மொத்தத்தில்',
  active: 'செயலில்',
  profile: 'சுயவிவரம்',
  settings: 'அமைப்புகள்',
  logout: 'வெளியேறு',
  agents: 'முகவர்கள்',

  // Time
  monday: 'திங்கள்',
  tuesday: 'செவ்வாய்',
  wednesday: 'புதன்',
  thursday: 'வியாழன்',
  friday: 'வெள்ளி',
  saturday: 'சனி',
  sunday: 'ஞாயிறு',

  january: 'ஜனவரி',
  february: 'பிப்ரவரி',
  march: 'மார்ச்',
  april: 'ஏப்ரல்',
  may: 'மே',
  june: 'ஜூன்',
  july: 'ஜூலை',
  august: 'ஆகஸ்ட்',
  september: 'செப்டம்பர்',
  october: 'அக்டோபர்',
  november: 'நவம்பர்',
  december: 'டிசம்பர்',

  // Topbar
  'updated': 'புதுப்பிக்கப்பட்டது',
  'switch-to-tamil': 'தமிழுக்கு மாற்று',
  'switch-to-english': 'ஆங்கிலத்துக்கு மாற்று',
  'switch-to-dark': 'இருள் முறைக்கு மாற்று',
  'switch-to-light': 'ஒளி முறைக்கு மாற்று',
  'loan-manager': 'கடன் மேலாளர்',
};

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Check localStorage for saved language, default to 'en'
    if (typeof window !== 'undefined') {
      const savedLanguage = localStorage.getItem('language');
      return savedLanguage || 'en';
    }
    return 'en';
  });

  const [isTransitioning, setIsTransitioning] = useState(false);

  const translations = language === 'ta' ? taTranslations : enTranslations;

  const t = (key) => {
    return translations[key] || key;
  };

  useEffect(() => {
    // Save to localStorage
    localStorage.setItem('language', language);

    // Add transition class for smooth language switching
    setIsTransitioning(true);
    const timer = setTimeout(() => setIsTransitioning(false), 300);

    return () => clearTimeout(timer);
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prevLang => prevLang === 'en' ? 'ta' : 'en');
  };

  const setEnglish = () => setLanguage('en');
  const setTamil = () => setLanguage('ta');

  const value = {
    language,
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