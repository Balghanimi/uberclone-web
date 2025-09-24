import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

// Translation object
const translations = {
  ar: {
    // App Title
    appName: 'توصيلة',
    
    // Navigation
    carpool: 'رحلات مشتركة',
    myRides: 'رحلاتي',
    messages: 'الرسائل',
    profile: 'الملف الشخصي',
    login: 'تسجيل الدخول',
    
    // Home Page
    findRide: 'البحث عن رحلة',
    offerRide: 'عرض رحلة',
    enterPickupLocation: 'أدخل موقع الانطلاق',
    enterDropLocation: 'أدخل موقع الوصول',
    dateTimeTitle: 'تاريخ ووقت المغادرة',
    today: 'اليوم',
    tomorrow: 'غداً',
    availableSeats: 'المقاعد المتاحة',
    pricePerSeat: 'السعر لكل مقعد',
    pressToSelect: 'اضغط للتحديد',
    next: 'التالي',
    
    // Seats
    seat: 'مقعد',
    seats: 'مقاعد',
    
    // Currency
    currency: 'د.ع',
    
    // Refund Policy
    refundTitle: 'تعرف على المزيد حول سياسة الاسترداد',
    refundSubtitle: 'وكيف نحمي أموالك',
    
    // Page Titles
    pageHome: 'توصيلة',
    pagePostOffer: 'انشر رحلة',
    pageOffers: 'العروض المتاحة',
    pagePostDemand: 'طلب مقعد',
    pageDemands: 'الطلبات المتاحة',
    pageRatings: 'إدارة التقييمات',
    pageMessages: 'الرسائل',
    pageProfile: 'الملف الشخصي',
    
    // Messages Page
    messagesTitle: 'الرسائل',
    messagesSubtitle: 'صفحة الرسائل قيد التطوير...',
    upcomingFeatures: 'المميزات القادمة:',
    chatWithDrivers: 'محادثات مع السائقين والركاب',
    instantNotifications: 'إشعارات فورية',
    locationSharing: 'مشاركة الموقع',
    tripConfirmation: 'تأكيد الرحلات',
    
    // Profile Page
    profileTitle: 'الملف الشخصي',
    profileSubtitle: 'صفحة الملف الشخصي قيد التطوير...',
    personalInfo: 'المعلومات الشخصية:',
    accountSettings: 'إعدادات الحساب',
    tripHistory: 'تاريخ الرحلات',
    ratingsReviews: 'التقييمات والمراجعات',
    paymentMethods: 'وسائل الدفع',
    settingsPrivacy: 'الإعدادات والخصوصية',
    
    // Features
    fastBooking: 'حجز سريع',
    safeTrips: 'رحلات آمنة',
    affordablePrices: 'أسعار مناسبة',
    
    // Common
    menu: 'القائمة',
    close: 'إغلاق',
    underDevelopment: 'قيد التطوير...',
    
    // Hero
    heroTitle: 'توصيلة',
    heroSubtitle: 'رحلات مشتركة آمنة وموثوقة — انشر رحلتك أو احجز مقعدك',
    publishTrip: 'انشر رحلة',
    searchTrip: 'ابحث عن رحلة'
  },
  
  en: {
    // App Title
    appName: 'Tawseela',
    
    // Navigation
    carpool: 'Carpool',
    myRides: 'My rides',
    messages: 'Messages',
    profile: 'Profile',
    login: 'Login',
    
    // Home Page
    findRide: 'Find a ride',
    offerRide: 'Offer a ride',
    enterPickupLocation: 'Enter pickup location',
    enterDropLocation: 'Enter drop location',
    dateTimeTitle: 'Date and time of departure',
    today: 'TODAY',
    tomorrow: 'TOMORROW',
    availableSeats: 'Available seats',
    pricePerSeat: 'Price per seat',
    pressToSelect: 'Press to select',
    next: 'NEXT',
    
    // Seats
    seat: 'seat',
    seats: 'seats',
    
    // Currency
    currency: 'IQD',
    
    // Refund Policy
    refundTitle: 'Learn more about our refund policy',
    refundSubtitle: 'and how we protect your money',
    
    // Page Titles
    pageHome: 'Tawseela',
    pagePostOffer: 'Post Offer',
    pageOffers: 'Available Offers',
    pagePostDemand: 'Request Seat',
    pageDemands: 'Available Requests',
    pageRatings: 'Ratings Management',
    pageMessages: 'Messages',
    pageProfile: 'Profile',
    
    // Messages Page
    messagesTitle: 'Messages',
    messagesSubtitle: 'Messages page is under development...',
    upcomingFeatures: 'Upcoming Features:',
    chatWithDrivers: 'Chat with drivers and passengers',
    instantNotifications: 'Instant notifications',
    locationSharing: 'Location sharing',
    tripConfirmation: 'Trip confirmation',
    
    // Profile Page
    profileTitle: 'Profile',
    profileSubtitle: 'Profile page is under development...',
    personalInfo: 'Personal Information:',
    accountSettings: 'Account settings',
    tripHistory: 'Trip history',
    ratingsReviews: 'Ratings and reviews',
    paymentMethods: 'Payment methods',
    settingsPrivacy: 'Settings and privacy',
    
    // Features
    fastBooking: 'Fast booking',
    safeTrips: 'Safe trips',
    affordablePrices: 'Affordable prices',
    
    // Common
    menu: 'Menu',
    close: 'Close',
    underDevelopment: 'Under development...',
    
    // Hero
    heroTitle: 'Tawseela',
    heroSubtitle: 'Safe and reliable carpooling — post your trip or book your seat',
    publishTrip: '🚗 Post Trip',
    searchTrip: '🔎 Find Trip'
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('ar');
  const [isRTL, setIsRTL] = useState(true);

  // Load saved language from localStorage
  useEffect(() => {
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage && (savedLanguage === 'ar' || savedLanguage === 'en')) {
      setLanguage(savedLanguage);
      setIsRTL(savedLanguage === 'ar');
      updateDocumentDirection(savedLanguage);
    }
  }, []);

  // Update document direction and language
  const updateDocumentDirection = (lang) => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang === 'ar' ? 'ar' : 'en';
  };

  const toggleLanguage = () => {
    const newLanguage = language === 'ar' ? 'en' : 'ar';
    setLanguage(newLanguage);
    setIsRTL(newLanguage === 'ar');
    updateDocumentDirection(newLanguage);
    localStorage.setItem('language', newLanguage);
  };

  const t = (key) => {
    return translations[language][key] || key;
  };

  const value = {
    language,
    isRTL,
    toggleLanguage,
    t
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export default LanguageContext;
