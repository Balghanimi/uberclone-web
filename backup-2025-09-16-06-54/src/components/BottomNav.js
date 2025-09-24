import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

// Simple outline SVG icons
const Icons = {
  carpool: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10h-1V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4H2L.5 11.1c-.8.2-1.5 1-1.5 1.9v3c0 .6.4 1 1 1h2"/>
      <circle cx="7" cy="17" r="2"/>
      <circle cx="17" cy="17" r="2"/>
      <path d="M5 9h10"/>
    </svg>
  ),
  myRides: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 19c-5 0-8-3-8-8s3-8 8-8 8 3 8 8-3 8-8 8z"/>
      <path d="M12 8l4 4-4 4"/>
      <path d="M8 12h8"/>
    </svg>
  ),
  messages: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      <path d="M8 10h8"/>
      <path d="M8 14h6"/>
    </svg>
  ),
  profile: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  )
};

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  const currentPath = location.pathname;

  // Dynamic navigation items with translations
  const NAV_ITEMS = [
    { 
      key: 'carpool', 
      label: t('carpool'), 
      icon: Icons.carpool,
      paths: ['/', '/offers', '/post-offer']
    },
    { 
      key: 'rides', 
      label: t('myRides'), 
      icon: Icons.myRides,
      paths: ['/my-rides', '/demands', '/post-demand']
    },
    { 
      key: 'messages', 
      label: t('messages'), 
      icon: Icons.messages,
      paths: ['/messages', '/chat']
    },
    { 
      key: 'profile', 
      label: t('profile'), 
      icon: Icons.profile,
      paths: ['/profile', '/settings', '/ratings']
    },
  ];

  // Determine active item based on current path
  const getActiveKey = () => {
    const activeItem = NAV_ITEMS.find(item => 
      item.paths.some(path => {
        if (path === '/') return currentPath === '/';
        return currentPath.startsWith(path);
      })
    );
    return activeItem?.key || 'carpool';
  };

  const activeKey = getActiveKey();

  const handleNavigation = (item) => {
    // Navigate to the primary path for each section
    const navigationMap = {
      'carpool': '/',
      'rides': '/demands',
      'messages': '/messages',
      'profile': '/profile'
    };
    
    const targetPath = navigationMap[item.key];
    if (targetPath && targetPath !== currentPath) {
      navigate(targetPath);
    }
  };

  // Hide bottom nav on certain screens
  const shouldHideBottomNav = () => {
    const hiddenPaths = ['/login', '/register', '/auth', '/onboarding'];
    return hiddenPaths.some(path => currentPath.startsWith(path));
  };

  if (shouldHideBottomNav()) {
    return null;
  }

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      height: '64px',
      padding: '0',
      background: 'var(--surface-primary)',
      borderTop: '1px solid var(--border-light)',
      boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.1)',
      direction: 'rtl',
      fontFamily: '"Cairo", "Tajawal", sans-serif'
    }}>
      {NAV_ITEMS.map((item) => {
        const isActive = activeKey === item.key;
        
        return (
          <button
            key={item.key}
            onClick={() => handleNavigation(item)}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-1)',
              height: '100%',
              border: 'none',
              background: 'transparent',
              color: isActive ? 'var(--primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              padding: 'var(--space-2) var(--space-1)',
              fontSize: '12px',
              fontWeight: '500',
              fontFamily: '"Cairo", "Tajawal", sans-serif',
              direction: 'rtl',
              outline: 'none'
            }}
            onMouseEnter={(e) => {
              if (!isActive) {
                e.target.style.color = 'var(--text-secondary)';
                e.target.style.background = 'var(--surface-secondary)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive) {
                e.target.style.color = 'var(--text-muted)';
                e.target.style.background = 'transparent';
              }
            }}
            onFocus={(e) => {
              e.target.style.boxShadow = 'inset 0 0 0 2px var(--primary)';
            }}
            onBlur={(e) => {
              e.target.style.boxShadow = 'none';
            }}
            aria-current={isActive ? 'page' : undefined}
            aria-label={item.label}
          >
            {/* Active indicator */}
            {isActive && (
              <div style={{
                position: 'absolute',
                top: 0,
                left: '20%',
                right: '20%',
                height: '2px',
                background: 'var(--primary)',
                borderRadius: '0 0 2px 2px'
              }} />
            )}
            
            {/* Icon */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '24px',
              height: '24px',
              color: 'inherit'
            }}>
              {item.icon}
            </div>
            
            {/* Label */}
            <span style={{
              fontSize: '12px',
              fontWeight: '500',
              lineHeight: '1',
              textAlign: 'center',
              color: 'inherit',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%'
            }}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;

