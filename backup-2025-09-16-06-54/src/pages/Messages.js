import React from 'react';
import { useLanguage } from '../context/LanguageContext';

const Messages = () => {
  const { t, isRTL } = useLanguage();

  return (
    <div className="container">
      <div style={{ paddingTop: 'var(--space-8)', textAlign: 'center' }}>
        <h1 className="headline">{t('messagesTitle')}</h1>
        <p className="muted">{t('messagesSubtitle')}</p>
        
        <div className="card" style={{ marginTop: 'var(--space-6)', textAlign: isRTL ? 'start' : 'left' }}>
          <h3>{t('upcomingFeatures')}</h3>
          <ul style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            <li>{t('chatWithDrivers')}</li>
            <li>{t('instantNotifications')}</li>
            <li>{t('locationSharing')}</li>
            <li>{t('tripConfirmation')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Messages;

