import React from 'react';
import { useLanguage } from '../context/LanguageContext';

const Profile = () => {
  const { t, isRTL } = useLanguage();

  return (
    <div className="container">
      <div style={{ paddingTop: 'var(--space-8)', textAlign: 'center' }}>
        <h1 className="headline">{t('profileTitle')}</h1>
        <p className="muted">{t('profileSubtitle')}</p>
        
        <div className="card" style={{ marginTop: 'var(--space-6)', textAlign: isRTL ? 'start' : 'left' }}>
          <h3>{t('personalInfo')}</h3>
          <ul style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            <li>{t('accountSettings')}</li>
            <li>{t('tripHistory')}</li>
            <li>{t('ratingsReviews')}</li>
            <li>{t('paymentMethods')}</li>
            <li>{t('settingsPrivacy')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Profile;

