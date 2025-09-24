import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const Home = () => {
  const [mode, setMode] = useState('find'); // 'find' or 'offer'
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropLocation, setDropLocation] = useState('');
  const [selectedDate, setSelectedDate] = useState('today');
  const [departureTime, setDepartureTime] = useState('09:23 PM');
  const [availableSeats, setAvailableSeats] = useState('1');
  const [pricePerSeat, setPricePerSeat] = useState('');
  const navigate = useNavigate();
  const { t, isRTL, language } = useLanguage();

  const handleNext = () => {
    if (mode === 'find') {
      navigate('/offers');
    } else {
      navigate('/post-offer');
    }
  };

  const getCurrentDate = () => {
    const today = new Date();
    const day = today.getDate();
    const locale = language === 'ar' ? 'ar-EG' : 'en-US';
    const month = today.toLocaleDateString(locale, { month: 'long' });
    return `${day} ${month}`;
  };

  return (
    <div style={{
      paddingTop: 'var(--space-4)',
      paddingBottom: '80px', // Space for bottom nav
      minHeight: '100vh',
      background: 'var(--surface-primary)'
    }}>
      <div className="container">
        {/* Mode Toggle */}
        <div style={{
          display: 'flex',
          gap: 'var(--space-2)',
          marginBottom: 'var(--space-6)',
          background: 'var(--surface-secondary)',
          borderRadius: 'var(--radius)',
          padding: 'var(--space-1)'
        }}>
          <button
            onClick={() => setMode('find')}
            style={{
              flex: 1,
              padding: 'var(--space-3) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: mode === 'find' ? 'var(--surface-primary)' : 'transparent',
              color: mode === 'find' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontSize: 'var(--text-base)',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: mode === 'find' ? 'var(--shadow-sm)' : 'none',
              direction: isRTL ? 'rtl' : 'ltr',
              textAlign: 'center'
            }}
          >
            {t('findRide')}
          </button>
          <button
            onClick={() => setMode('offer')}
            style={{
              flex: 1,
              padding: 'var(--space-3) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: mode === 'offer' ? 'var(--primary)' : 'transparent',
              color: mode === 'offer' ? 'white' : 'var(--text-secondary)',
              fontSize: 'var(--text-base)',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: mode === 'offer' ? 'var(--shadow-sm)' : 'none',
              direction: isRTL ? 'rtl' : 'ltr',
              textAlign: 'center'
            }}
          >
            {t('offerRide')}
          </button>
        </div>

        {/* Location Inputs */}
        <div style={{
          background: 'var(--surface-primary)',
          borderRadius: 'var(--radius)',
          border: '1px solid var(--border-light)',
          marginBottom: 'var(--space-6)',
          overflow: 'hidden'
        }}>
          {/* Pickup Location */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: 'var(--space-4)',
            borderBottom: '1px solid var(--border-light)'
          }}>
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              border: '3px solid var(--primary)',
              marginLeft: 'var(--space-3)',
              flexShrink: 0
            }} />
            <input
              type="text"
              placeholder={t('enterPickupLocation')}
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                fontSize: 'var(--text-base)',
                color: 'var(--text-primary)',
                background: 'transparent',
                direction: isRTL ? 'rtl' : 'ltr',
                textAlign: 'start'
              }}
            />
            <button style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontSize: 'var(--text-lg)',
              cursor: 'pointer',
              padding: 'var(--space-1)'
            }}>
              ↕
            </button>
          </div>

          {/* Connecting Line */}
          <div style={{
            height: '1px',
            background: 'var(--border-light)',
            margin: '0 var(--space-4) 0 calc(var(--space-4) + 6px)',
            borderLeft: '2px dotted var(--border-medium)',
            borderRight: 'none',
            borderTop: 'none',
            borderBottom: 'none',
            width: '2px',
            height: 'var(--space-3)',
            marginBottom: '-1px'
          }} />

          {/* Drop Location */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: 'var(--space-4)'
          }}>
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '2px',
              backgroundColor: 'var(--text-muted)',
              marginLeft: 'var(--space-3)',
              flexShrink: 0
            }} />
            <input
              type="text"
              placeholder={t('enterDropLocation')}
              value={dropLocation}
              onChange={(e) => setDropLocation(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                fontSize: 'var(--text-base)',
                color: 'var(--text-primary)',
                background: 'transparent',
                direction: isRTL ? 'rtl' : 'ltr',
                textAlign: 'start'
              }}
            />
          </div>
        </div>

        {/* Date and Time */}
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h3 style={{
            fontSize: 'var(--text-lg)',
            fontWeight: '600',
            color: 'var(--text-primary)',
            marginBottom: 'var(--space-3)',
            textAlign: 'start'
          }}>
            {t('dateTimeTitle')}
          </h3>
          
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-4)',
            marginBottom: 'var(--space-4)'
          }}>
            <span style={{
              fontSize: 'var(--text-lg)',
              fontWeight: '500',
              color: 'var(--text-primary)'
            }}>
              {getCurrentDate()}، {departureTime}
            </span>
          </div>

          <div style={{
            display: 'flex',
            gap: 'var(--space-3)'
          }}>
            <button
              onClick={() => setSelectedDate('today')}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: 'none',
                borderRadius: 'var(--radius)',
                background: selectedDate === 'today' ? 'var(--primary)' : 'var(--surface-secondary)',
                color: selectedDate === 'today' ? 'white' : 'var(--text-secondary)',
                fontSize: 'var(--text-sm)',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              {t('today')}
            </button>
            <button
              onClick={() => setSelectedDate('tomorrow')}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: 'none',
                borderRadius: 'var(--radius)',
                background: selectedDate === 'tomorrow' ? 'var(--primary)' : 'var(--surface-secondary)',
                color: selectedDate === 'tomorrow' ? 'white' : 'var(--text-secondary)',
                fontSize: 'var(--text-sm)',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              {t('tomorrow')}
            </button>
          </div>
        </div>

        {/* Seats and Price */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)'
        }}>
          <div>
            <label style={{
              display: 'block',
              fontSize: 'var(--text-base)',
              fontWeight: '500',
              color: 'var(--text-primary)',
              marginBottom: 'var(--space-2)',
              textAlign: 'start'
            }}>
              {t('availableSeats')}
            </label>
            <select
              value={availableSeats}
              onChange={(e) => setAvailableSeats(e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-3)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius)',
                fontSize: 'var(--text-base)',
                background: 'var(--surface-primary)',
                color: 'var(--text-primary)',
                direction: isRTL ? 'rtl' : 'ltr'
              }}
            >
              <option value="1">1 {t('seat')}</option>
              <option value="2">2 {t('seats')}</option>
              <option value="3">3 {t('seats')}</option>
              <option value="4">4 {t('seats')}</option>
            </select>
          </div>
          
          <div>
            <label style={{
              display: 'block',
              fontSize: 'var(--text-base)',
              fontWeight: '500',
              color: 'var(--text-primary)',
              marginBottom: 'var(--space-2)',
              textAlign: 'start'
            }}>
              {t('pricePerSeat')}
            </label>
            <select
              value={pricePerSeat}
              onChange={(e) => setPricePerSeat(e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-3)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius)',
                fontSize: 'var(--text-base)',
                background: 'var(--surface-primary)',
                color: pricePerSeat ? 'var(--text-primary)' : 'var(--text-muted)',
                direction: isRTL ? 'rtl' : 'ltr'
              }}
            >
              <option value="" disabled>{t('pressToSelect')}</option>
              <option value="10000">10,000 {t('currency')}</option>
              <option value="15000">15,000 {t('currency')}</option>
              <option value="20000">20,000 {t('currency')}</option>
              <option value="25000">25,000 {t('currency')}</option>
              <option value="30000">30,000 {t('currency')}</option>
            </select>
          </div>
        </div>

        {/* Next Button */}
        <button
          onClick={handleNext}
          className="btn btn-solid"
          style={{
            width: '100%',
            padding: 'var(--space-4)',
            fontSize: 'var(--text-lg)',
            fontWeight: '600',
            marginBottom: 'var(--space-6)',
            background: (pickupLocation && dropLocation) ? 'var(--primary)' : 'var(--text-muted)',
            cursor: (pickupLocation && dropLocation) ? 'pointer' : 'not-allowed'
          }}
          disabled={!pickupLocation || !dropLocation}
        >
          {t('next')}
        </button>

        {/* Refund Policy */}
        <div style={{
          background: 'linear-gradient(135deg, #9CA3AF, #6B7280)',
          borderRadius: 'var(--radius)',
          padding: 'var(--space-4)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          color: 'white'
        }}>
          <div style={{
            fontSize: '2rem',
            flexShrink: 0
          }}>
            🛡️
          </div>
          <div style={{ textAlign: isRTL ? 'right' : 'left' }}>
            <div style={{
              fontSize: 'var(--text-base)',
              fontWeight: '600',
              marginBottom: 'var(--space-1)'
            }}>
              {t('refundTitle')}
            </div>
            <div style={{
              fontSize: 'var(--text-sm)',
              opacity: 0.9
            }}>
              {t('refundSubtitle')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
