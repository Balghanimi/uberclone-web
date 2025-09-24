import React, { useMemo, useState } from 'react';
import { useOffers } from '../../context/OffersContext';
import { useRatings } from '../../context/RatingContext';
import { useAuth } from '../../context/AuthContext';
import RatingModal from '../../components/RatingModal';
import RatingDisplay from '../../components/RatingDisplay';
import { ListSkeleton, EmptyOffersState } from '../../components/Skeleton';
import AuthModal from '../../components/Auth/AuthModal';

export default function ViewOffers() {
  const { offers, clearOffers } = useOffers();
  const { addRating } = useRatings();
  const { user, isAuthenticated } = useAuth();
  const [gov, setGov] = useState('');
  const [area, setArea] = useState('');
  const [date, setDate] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [passengerSeats, setPassengerSeats] = useState('1');
  const [errors, setErrors] = useState({});
  const [showChat, setShowChat] = useState(false);
  
  // Rating modal states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingOffer, setRatingOffer] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [chatOfferId, setChatOfferId] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // محاكاة التحميل (لاحقاً سيتم ربطه بقاعدة البيانات)
  const simulateLoading = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  };

  // تشغيل التحميل عند تغيير الفلاتر
  React.useEffect(() => {
    if (gov || area || date || maxPrice) {
      simulateLoading();
    }
  }, [gov, area, date, maxPrice]);

  // دالة للانتقال إلى صفحة إضافة رحلة
  const handleAddOffer = () => {
    window.location.href = '/post-offer';
  };

  const governorates = useMemo(() => {
    const set = new Set();
    offers.forEach((r) => {
      const g = (r.from || '').split(' - ')[0];
      if (g) set.add(g);
    });
    return Array.from(set);
  }, [offers]);

  const areas = useMemo(() => {
    if (!gov) return [];
    const set = new Set();
    offers.forEach((r) => {
      const [g, a] = (r.from || '').split(' - ');
      if (g === gov && a) set.add(a);
    });
    return Array.from(set);
  }, [offers, gov]);

  const filtered = useMemo(() => {
    return offers.filter((r) => {
      const matchesGov = gov ? (r.from || '').startsWith(gov) : true;
      const matchesArea = area ? (r.from || '').includes(` - ${area}`) : true;
      const matchesDate = date ? new Date(r.date).toISOString().slice(0,10) === date : true;
      const matchesPrice = maxPrice ? Number(r.price) <= Number(maxPrice) : true;
      return matchesGov && matchesArea && matchesDate && matchesPrice;
    });
  }, [offers, gov, area, date, maxPrice]);

  // معالجة التقييم
  const handleRating = (ratingData) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    const ratingInfo = {
      tripId: ratingOffer.id,
      ratedUserId: ratingOffer.driverPhone, // استخدام رقم الهاتف كمعرف مؤقت
      raterUserId: user.id,
      rating: ratingData.rating,
      comment: ratingData.comment,
      userType: 'driver'
    };

    addRating(ratingInfo);
    alert('تم إرسال التقييم بنجاح! شكراً لك');
  };

  // فتح نافذة التقييم
  const openRatingModal = (offer) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    setRatingOffer(offer);
    setShowRatingModal(true);
  };

  // معالجة الحجز
  const handleBooking = (offer) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    setSelectedOffer(offer);
    setShowModal(true);
    setErrors({});
  };

  // معالجة الدردشة
  const handleChat = (offerId) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    setChatOfferId(offerId);
    setShowChat(true);
  };

  if (!offers.length) {
    return <div style={{ padding: '2rem' }}>لا توجد عروض بعد. يمكنك إضافة عرض من صفحة "عرض مقعد".</div>;
  }

  return (
    <div style={{ 
      maxWidth: 900, 
      margin: '1rem auto', 
      padding: '0 16px',
      background: '#ffffff',
      borderRadius: '12px',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
    }}>
      {/* Header */}
      <div style={{ 
        padding: '20px 0 16px 0',
        borderBottom: '1px solid #e5e7eb',
        marginBottom: '20px'
      }}>
        <h2 style={{ 
          margin: '0 0 8px 0', 
          fontSize: '24px',
          fontWeight: '700',
          color: '#1f2937',
          textAlign: 'center'
        }}>
          🔎 عروض المقاعد
        </h2>
        <p style={{ 
          margin: '0',
          fontSize: '14px',
          color: '#6b7280',
          textAlign: 'center'
        }}>
          للركاب - تصفح العروض المتاحة
        </p>
      </div>

      {/* Filters */}
      <div style={{ 
        background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', 
        padding: '20px', 
        borderRadius: '12px', 
        border: '1px solid #0ea5e9',
        marginBottom: '20px'
      }}>
        <h3 style={{ 
          margin: '0 0 16px 0', 
          fontSize: '16px',
          fontWeight: '600',
          color: '#0369a1',
          textAlign: 'center'
        }}>
          🔍 فلترة العروض
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '6px', 
              fontSize: '14px',
              fontWeight: '600',
              color: '#0369a1'
            }}>
              المحافظة
            </label>
            <select 
              value={gov} 
              onChange={(e) => { setGov(e.target.value); setArea(''); }}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #0ea5e9',
                borderRadius: '8px',
                fontSize: '14px',
                background: 'white'
              }}
            >
              <option value="">كل المحافظات</option>
              {governorates.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '6px', 
              fontSize: '14px',
              fontWeight: '600',
              color: '#0369a1'
            }}>
              المنطقة
            </label>
            <select 
              value={area} 
              onChange={(e) => setArea(e.target.value)} 
              disabled={!gov}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #0ea5e9',
                borderRadius: '8px',
                fontSize: '14px',
                background: gov ? 'white' : '#f9fafb'
              }}
            >
              <option value="">كل المناطق</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '6px', 
              fontSize: '14px',
              fontWeight: '600',
              color: '#0369a1'
            }}>
              التاريخ
            </label>
            <input 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #0ea5e9',
                borderRadius: '8px',
                fontSize: '14px',
                background: 'white'
              }}
            />
          </div>
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '6px', 
              fontSize: '14px',
              fontWeight: '600',
              color: '#0369a1'
            }}>
              السعر الأقصى
            </label>
            <input 
              type="number" 
              placeholder="مثال: 20000" 
              value={maxPrice} 
              onChange={(e) => setMaxPrice(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #0ea5e9',
                borderRadius: '8px',
                fontSize: '14px',
                background: 'white'
              }}
            />
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: '12px' }}>
          <button 
            onClick={clearOffers}
            style={{
              background: '#dc2626',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            مسح الكل (اختبار)
          </button>
        </div>
      </div>

      {/* Offers List */}
      <div style={{ display: 'grid', gap: '16px' }}>
        {isLoading ? (
          <ListSkeleton count={3} />
        ) : filtered.length === 0 ? (
          <EmptyOffersState onAddOffer={handleAddOffer} />
        ) : (
          filtered.map((r) => {
          const formattedDate = (() => {
            try { return new Intl.DateTimeFormat('ar-IQ', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.date)); } catch { return r.date; }
          })();
          const formattedPrice = (() => {
            try { return new Intl.NumberFormat('ar-IQ', { style: 'currency', currency: 'IQD', maximumFractionDigits: 0 }).format(r.price); } catch { return `${r.price} IQD`; }
          })();
          
          return (
            <div
              key={r.id}
              style={{
                background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '20px',
                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
                transition: 'all 0.3s ease',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={(e) => { 
                e.currentTarget.style.transform = 'translateY(-4px)'; 
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.1)'; 
              }}
              onMouseLeave={(e) => { 
                e.currentTarget.style.transform = 'translateY(0)'; 
                e.currentTarget.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.05)'; 
              }}
            >
              {/* Route Header */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                marginBottom: '16px',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ 
                  fontSize: '18px', 
                  fontWeight: '700', 
                  color: '#1f2937',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ 
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    color: 'white',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    🚗
                  </span>
                  {r.from}
                  <span style={{ margin: '0 8px', color: '#9CA3AF', fontSize: '16px' }}>→</span>
                  {r.to}
                </div>
                
                <div style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 4px rgba(16, 185, 129, 0.3)'
                }}>
                  💰 {formattedPrice}
                  <span style={{ 
                    background: 'rgba(255,255,255,0.2)', 
                    padding: '2px 8px', 
                    borderRadius: '10px',
                    fontSize: '11px'
                  }}>
                    {r.negotiable ? 'قابل للتفاوض' : 'ثابت'}
                  </span>
                </div>
              </div>

                {/* Driver Info */}
                <div style={{
                  background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                  padding: '16px',
                  borderRadius: '12px',
                  border: '1px solid #0ea5e9',
                  marginBottom: '16px'
                }}>
                  <h4 style={{
                    margin: '0 0 12px 0',
                    fontSize: '16px',
                    fontWeight: '600',
                    color: '#0369a1',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    👤 معلومات السائق
                  </h4>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '12px',
                    fontSize: '14px',
                    color: '#374151'
                  }}>
                    <div>
                      <strong style={{ color: '#0369a1' }}>الاسم:</strong> {r.driverName}
                    </div>
                    <div>
                      <strong style={{ color: '#0369a1' }}>الهاتف:</strong> {r.driverPhone}
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <strong style={{ color: '#0369a1' }}>السيارة:</strong> {r.carModel}
                    </div>
                    <div style={{ gridColumn: '1 / -1', marginTop: '8px' }}>
                      <strong style={{ color: '#0369a1' }}>التقييم:</strong>
                      <div style={{ marginTop: '4px' }}>
                        <RatingDisplay 
                          userId={r.driverPhone} 
                          userType="driver" 
                          size="small"
                        />
                      </div>
                    </div>
                  </div>
                </div>

              {/* Trip Details */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px'
              }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '16px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#f3f4f6',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '14px',
                    color: '#374151'
                  }}>
                    🕒 {formattedDate}
                  </div>
                  <div style={{
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    color: 'white',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    💺 {r.seats} مقعد متاح
                  </div>
                </div>
              </div>

                {/* Action Buttons */}
                <div style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'flex-end',
                  flexWrap: 'wrap'
                }}>
                  <button
                    onClick={() => handleBooking(r)}
                    style={{
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 20px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(16, 185, 129, 0.3)',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(-1px)';
                      e.target.style.boxShadow = '0 4px 8px rgba(16, 185, 129, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = '0 2px 4px rgba(16, 185, 129, 0.3)';
                    }}
                  >
                    🎫 حجز الرحلة
                  </button>
                  <button
                    onClick={() => openRatingModal(r)}
                    style={{
                      background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 20px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(245, 158, 11, 0.3)',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(-1px)';
                      e.target.style.boxShadow = '0 4px 8px rgba(245, 158, 11, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = '0 2px 4px rgba(245, 158, 11, 0.3)';
                    }}
                  >
                    ⭐ تقييم السائق
                  </button>
                  <button
                    onClick={() => handleChat(r.id)}
                    style={{
                      background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 20px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(59, 130, 246, 0.3)',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(-1px)';
                      e.target.style.boxShadow = '0 4px 8px rgba(59, 130, 246, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = '0 2px 4px rgba(59, 130, 246, 0.3)';
                    }}
                  >
                    💬 محادثة
                  </button>
                </div>
            </div>
          );
        })
      )}
      </div>

      {showModal && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          }}
          onClick={() => setShowModal(false)}
        >
          <div
            style={{ background: '#fff', borderRadius: 12, padding: 16, width: 'min(520px, 92vw)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, marginBottom: 8 }}>حجز الرحلة</h3>
            {selectedOffer ? (
              <div style={{ marginBottom: 12, color: '#374151' }}>
                <strong>{selectedOffer.from}</strong>
                <span style={{ margin: '0 6px', color: '#9CA3AF' }}>→</span>
                <strong>{selectedOffer.to}</strong>
                <div style={{ fontSize: 14, marginTop: 4 }}>
                  <strong>السائق:</strong> {selectedOffer.driverName} | <strong>السيارة:</strong> {selectedOffer.carModel}
                </div>
              </div>
            ) : null}
            <div style={{ display: 'grid', gap: 10 }}>
              <div>
                <input
                  placeholder="الاسم الكامل"
                  value={passengerName}
                  onChange={(e) => { setPassengerName(e.target.value); if (errors.name) setErrors((p) => ({ ...p, name: undefined })); }}
                  aria-invalid={!!errors.name}
                />
                {errors.name ? <div style={{ color: 'crimson', fontSize: 12 }}>{errors.name}</div> : null}
              </div>
              <div>
                <input
                  placeholder="رقم الهاتف"
                  inputMode="tel"
                  value={passengerPhone}
                  onChange={(e) => { setPassengerPhone(e.target.value); if (errors.phone) setErrors((p) => ({ ...p, phone: undefined })); }}
                  aria-invalid={!!errors.phone}
                />
                {errors.phone ? <div style={{ color: 'crimson', fontSize: 12 }}>{errors.phone}</div> : null}
              </div>
              <div>
                <input
                  placeholder="عدد المقاعد"
                  type="number"
                  min={1}
                  value={passengerSeats}
                  onChange={(e) => { setPassengerSeats(e.target.value); if (errors.seats) setErrors((p) => ({ ...p, seats: undefined })); }}
                  aria-invalid={!!errors.seats}
                />
                {errors.seats ? <div style={{ color: 'crimson', fontSize: 12 }}>{errors.seats}</div> : null}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button onClick={() => setShowModal(false)} style={{ background: '#e5e7eb', color: '#111827' }}>إلغاء</button>
              <button
                onClick={() => {
                  const newErrors = {};
                  if (!passengerName.trim()) newErrors.name = 'الاسم مطلوب';
                  if (!passengerPhone.trim() || passengerPhone.trim().length < 7) newErrors.phone = 'رقم هاتف غير صالح';
                  const n = Number(passengerSeats);
                  if (!n || Number.isNaN(n) || n <= 0) newErrors.seats = 'عدد غير صالح';
                  setErrors(newErrors);
                  if (Object.keys(newErrors).length) return;
                  alert('تم إرسال طلب الحجز (تجريبي)');
                  setShowModal(false);
                  setPassengerName('');
                  setPassengerPhone('');
                  setPassengerSeats('1');
                }}
              >
                تأكيد الحجز
              </button>
            </div>
          </div>
        </div>
      )}

      {showChat && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setShowChat(false)}
        >
          <div style={{ background: '#fff', borderRadius: 12, width: 'min(560px, 92vw)', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: 12, borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>محادثة خاصة</strong>
              <button onClick={() => setShowChat(false)} style={{ background: '#e5e7eb', color: '#111827' }}>إغلاق</button>
            </div>
            <div style={{ padding: 12, overflowY: 'auto', flex: 1 }}>
              {(() => {
                const key = `chat:${chatOfferId}`;
                let msgs = [];
                try { msgs = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
                if (!Array.isArray(msgs)) msgs = [];
                return msgs.map((m, idx) => (
                  <div key={idx} style={{ marginBottom: 8, display: 'flex', justifyContent: m.role === 'me' ? 'flex-end' : 'flex-start' }}>
                    <div style={{ background: m.role === 'me' ? 'var(--brand, #3B82F6)' : '#f3f4f6', color: m.role === 'me' ? '#fff' : '#111827', padding: '8px 10px', borderRadius: 10, maxWidth: '80%' }}>
                      {m.text}
                    </div>
                  </div>
                ));
              })()}
            </div>
            <div style={{ padding: 12, borderTop: '1px solid #e5e7eb', display: 'flex', gap: 8 }}>
              <input
                placeholder="اكتب رسالة..."
                style={{ flex: 1 }}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const text = chatInput.trim();
                    if (!text) return;
                    const key = `chat:${chatOfferId}`;
                    let msgs = [];
                    try { msgs = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
                    if (!Array.isArray(msgs)) msgs = [];
                    const next = [...msgs, { role: 'me', text, ts: Date.now() }];
                    localStorage.setItem(key, JSON.stringify(next));
                    setChatInput('');
                    // force rerender by toggling state
                    setShowChat(false); setTimeout(() => setShowChat(true), 0);
                  }
                }}
              />
              <button onClick={() => {
                const text = chatInput.trim();
                if (!text) return;
                const key = `chat:${chatOfferId}`;
                let msgs = [];
                try { msgs = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
                if (!Array.isArray(msgs)) msgs = [];
                const next = [...msgs, { role: 'me', text, ts: Date.now() }];
                localStorage.setItem(key, JSON.stringify(next));
                setChatInput('');
                setShowChat(false); setTimeout(() => setShowChat(true), 0);
              }}>إرسال</button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      <RatingModal
        isOpen={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        onSubmit={handleRating}
        ratedUserName={ratingOffer?.driverName || ''}
        userType="driver"
        tripInfo={
          ratingOffer
            ? {
                from: ratingOffer.from,
                to: ratingOffer.to,
                date: ratingOffer.date,
              }
            : null
        }
      />

      {/* Authentication Modal */}
      <AuthModal 
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode="login"
      />
    </div>
  );
}
