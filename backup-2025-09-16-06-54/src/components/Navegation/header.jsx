import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import styles from './Header.module.css';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import AuthModal from '../Auth/AuthModal';
import UserProfile from '../Auth/UserProfile';

const Header = ({ title }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const { language, toggleLanguage, t, isRTL } = useLanguage();
  const location = useLocation();

  // Dynamic page titles based on routes
  const getPageTitle = () => {
    const path = location.pathname;
    const titleMap = {
      '/': t('pageHome'),
      '/post-offer': t('pagePostOffer'),
      '/offers': t('pageOffers'),
      '/post-demand': t('pagePostDemand'),
      '/demands': t('pageDemands'),
      '/ratings': t('pageRatings'),
      '/messages': t('pageMessages'),
      '/profile': t('pageProfile'),
      '/rating-stats': 'إحصائيات التقييمات',
      '/top-ratings': 'أفضل التقييمات',
      '/recent-ratings': 'أحدث التقييمات',
      '/bad-ratings': 'التقييمات السيئة',
      '/ratings-by-location': 'التقييمات حسب الموقع',
      '/ratings-by-user-type': 'التقييمات حسب نوع المستخدم',
      '/ratings-by-date': 'التقييمات حسب التاريخ',
      '/ratings-by-comments': 'التقييمات حسب التعليقات',
      '/ratings-by-rating': 'التقييمات حسب الدرجة'
    };
    return titleMap[path] || title || t('appName');
  };

  const toggleDrawer = () => {
    setDrawerOpen(prev => !prev);
  };

  const handleAuthClick = () => {
    if (isAuthenticated) {
      setShowUserProfile(true);
    } else {
      setShowAuthModal(true);
    }
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.left}>
          <button 
            className={styles.hamburgerButton} 
            onClick={toggleDrawer}
            aria-label={t('menu')}
            aria-expanded={drawerOpen}
          >
            ☰
          </button>
        </div>
        
        <div className={styles.center}>
          <h1 className={styles.title}>{getPageTitle()}</h1>
        </div>
        
        <div className={styles.right}>
          <div className={styles.rightActions}>
            <button 
              className={styles.languageChip}
              onClick={toggleLanguage}
              aria-label={language === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
            >
              {language === 'ar' ? 'EN' : 'ع'}
            </button>
            <button 
              className={styles.loginButton}
              onClick={handleAuthClick}
            >
              {isAuthenticated ? user.name : t('login')}
            </button>
            {isAuthenticated && (
              <div 
                className={styles.userAvatar}
                onClick={handleAuthClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    handleAuthClick();
                  }
                }}
                aria-label="الملف الشخصي"
              >
                {user.userType === 'driver' ? '🚗' : '🧑‍💼'}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Simple Drawer Placeholder */}
      {drawerOpen && (
        <div className={styles.drawer}>
          <div className={styles.drawerOverlay} onClick={toggleDrawer} />
          <nav className={styles.drawerContent}>
            <div className={styles.drawerHeader}>
              <h3>{t('menu')}</h3>
              <button 
                className={styles.drawerClose}
                onClick={toggleDrawer}
                aria-label={t('close')}
              >
                ✕
              </button>
            </div>
            <div className={styles.drawerBody}>
              <p className={styles.placeholder}>{t('underDevelopment')}</p>
            </div>
          </nav>
        </div>
      )}

      {/* Authentication Modal */}
      <AuthModal 
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />

      {/* User Profile Modal */}
      <UserProfile 
        isOpen={showUserProfile}
        onClose={() => setShowUserProfile(false)}
      />
    </>
  );
};

export default Header;



