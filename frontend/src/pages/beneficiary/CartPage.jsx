import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { bookingAPI } from '../../services/api';
import { formatMonth, currentMonthYear, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './CartPage.css';

const ITEM_ICONS = {
  rice:     { icon: '🌾', color: '#f59e0b', bg: '#fef3c7' },
  wheat:    { icon: '🌿', color: '#84cc16', bg: '#f7fee7' },
  sugar:    { icon: '🍬', color: '#ec4899', bg: '#fdf2f8' },
  oil:      { icon: '🫙', color: '#f97316', bg: '#fff7ed' },
  dal:      { icon: '🫘', color: '#a78bfa', bg: '#f5f3ff' },
  salt:     { icon: '🧂', color: '#64748b', bg: '#f8fafc' },
  kerosene: { icon: '⚗',  color: '#06b6d4', bg: '#ecfeff' },
  milk:     { icon: '🥛', color: '#60a5fa', bg: '#eff6ff' },
  default:  { icon: '📦', color: '#6366f1', bg: '#eef2ff' },
};

function getItemStyle(name = '') {
  const key = Object.keys(ITEM_ICONS).find(k => name.toLowerCase().includes(k));
  return ITEM_ICONS[key] || ITEM_ICONS.default;
}

function formatDeadline(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getDaysLeft(deadlineStr) {
  if (!deadlineStr) return null;
  return Math.ceil((new Date(deadlineStr) - new Date()) / (1000 * 60 * 60 * 24));
}

function formatRupees(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(amount || 0);
}

function SlotCard({ slot, selected, onSelect }) {
  const daysLeft  = getDaysLeft(slot.pickupDeadline);
  const isExpired = slot.isExpired;
  const isActive  = slot.isActive;
  let statusLabel = isExpired ? 'Expired' : isActive ? 'Active now' : 'Upcoming';
  let statusColor = isExpired ? 'var(--rose)' : isActive ? 'var(--emerald)' : 'var(--sky)';

  return (
    <div
      className={`slot-card ${selected ? 'slot-card-selected' : ''} ${isExpired ? 'slot-card-expired' : ''}`}
      onClick={() => !isExpired && onSelect(slot.slotNumber)}
    >
      <div className="slot-card-top">
        <div className="slot-number">Slot {slot.slotNumber}</div>
        <span className="slot-status-label" style={{ color: statusColor }}>{statusLabel}</span>
      </div>
      <div className="slot-dates">
        <div className="slot-date-row">
          <span className="slot-date-label">Pickup window</span>
          <span className="slot-date-value">{formatDeadline(slot.pickupStart)} – {formatDeadline(slot.pickupDeadline)}</span>
        </div>
        <div className="slot-date-row">
          <span className="slot-date-label">Deadline</span>
          <span className="slot-date-value" style={{ color: isExpired ? 'var(--rose)' : 'var(--text-primary)', fontWeight: 600 }}>
            {formatDeadline(slot.pickupDeadline)}
          </span>
        </div>
      </div>
      {!isExpired && daysLeft !== null && (
        <div className="slot-days-left" style={{
          background: daysLeft <= 2 ? 'var(--rose-light)' : daysLeft <= 4 ? 'var(--amber-light)' : 'var(--emerald-light)',
          color:      daysLeft <= 2 ? 'var(--rose)'      : daysLeft <= 4 ? 'var(--amber)'       : 'var(--emerald)',
        }}>
          {daysLeft > 0 ? `${daysLeft} day${daysLeft !== 1 ? 's' : ''} remaining` : 'Last day today!'}
        </div>
      )}
      {isExpired && <div className="slot-expired-msg">Deadline has passed — cannot book</div>}
      {selected && !isExpired && <div className="slot-selected-check">✓ Selected</div>}
    </div>
  );
}

export default function CartPage() {
  const navigate = useNavigate();
  const { cartItems, removeFromCart, clearCart } = useCart();
  const { month, year } = currentMonthYear();

  const [slotOptions,  setSlotOptions]  = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [booking,      setBooking]      = useState(false);
  const [booked,       setBooked]       = useState(false);
  const [bookedSlot,   setBookedSlot]   = useState(null);
  const [step,         setStep]         = useState(1);

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.pricePerUnit || 0), 0);

  useEffect(() => {
    bookingAPI.getSlotOptions()
      .then(({ data }) => setSlotOptions(data.data.slots))
      .catch(() => toast.error('Failed to load slot options.'))
      .finally(() => setLoading(false));
  }, []);

  const handleBookAll = async () => {
    if (!selectedSlot) { toast.error('Please select a slot first!'); return; }
    setBooking(true);
    try {
      const { data } = await bookingAPI.createMultiple(cartItems.map(i => i._id), selectedSlot);
      setBookedSlot(data.data.slot);
      setBooked(true);
      clearCart();
      toast.success('🎉 Slot booked successfully!');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBooking(false);
    }
  };

  // ── Success Screen ──────────────────────────────────────────────────────────
  if (booked && bookedSlot) {
    const daysLeft = getDaysLeft(bookedSlot.pickupDeadline);
    const items    = bookedSlot.inventoryItems?.length > 0 ? bookedSlot.inventoryItems : [bookedSlot.inventoryId];
    return (
      <div className="page fade-in">
        <div className="cart-success">
          <div className="cart-success-icon">🎉</div>
          <h1>Booking Confirmed!</h1>
          <p>Your ration slot has been booked for {formatMonth(month, year)}</p>

          <div className="cart-success-slot-info">
            <div className="css-row"><span>Slot</span><strong>Slot {bookedSlot.slotNumber}</strong></div>
            <div className="css-row"><span>Pickup deadline</span><strong style={{ color: 'var(--rose)' }}>{formatDeadline(bookedSlot.pickupDeadline)}</strong></div>
            <div className="css-row">
              <span>Days remaining</span>
              <strong style={{ color: daysLeft <= 2 ? 'var(--rose)' : 'var(--emerald)' }}>
                {daysLeft > 0 ? `${daysLeft} days` : 'Today is the last day!'}
              </strong>
            </div>
            <div className="css-row total-row">
              <span>Total Amount</span>
              <strong style={{ color: 'var(--emerald)', fontSize: 18 }}>{formatRupees(bookedSlot.totalAmount)}</strong>
            </div>
          </div>

          <div className="cart-success-warning">
            ⚠ You must collect your ration by <strong>{formatDeadline(bookedSlot.pickupDeadline)}</strong>.
            If not collected, your booking will be <strong>automatically cancelled</strong>.
          </div>

          <div className="cart-success-items">
            {items.map((inv, i) => {
              const style = getItemStyle(inv?.itemName || '');
              return (
                <div key={i} className="cart-success-item">
                  <span>{style.icon} {inv?.itemName}</span>
                  <span style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                    {inv?.pricePerUnit > 0 ? formatRupees(inv.pricePerUnit) : 'Free'}
                  </span>
                </div>
              );
            })}
            <div className="cart-success-item" style={{ borderTop: '2px solid var(--border)', marginTop: 4, paddingTop: 8 }}>
              <strong>Total</strong>
              <strong style={{ color: 'var(--emerald)', fontSize: 16 }}>{formatRupees(bookedSlot.totalAmount)}</strong>
            </div>
          </div>

          <div className="cart-success-actions">
            <button className="btn btn-primary" onClick={() => navigate('/my-orders')}>View My Orders →</button>
            <button className="btn btn-outline" onClick={() => navigate('/shop')}>Back to Shop</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1>{step === 1 ? 'My Cart' : 'Choose Your Slot'}</h1>
          <p>{step === 1 ? 'Review your selected items before booking' : 'Select a pickup week for your ration'}</p>
        </div>
        <div className="cart-steps">
          <div className={`cart-step ${step >= 1 ? 'active' : ''}`}><div className="cart-step-num">1</div><span>Cart</span></div>
          <div className="cart-step-line" />
          <div className={`cart-step ${step >= 2 ? 'active' : ''}`}><div className="cart-step-num">2</div><span>Choose Slot</span></div>
          <div className="cart-step-line" />
          <div className={`cart-step ${booked ? 'active' : ''}`}><div className="cart-step-num">3</div><span>Confirmed</span></div>
        </div>
      </div>

      {/* ── STEP 1: Cart ── */}
      {step === 1 && (
        <>
          {cartItems.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🛒</div>
              <h3>Your cart is empty</h3>
              <p>Go to the Ration Shop and add items to your cart.</p>
              <button className="btn btn-primary" onClick={() => navigate('/shop')}>Browse Ration Shop →</button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items-section">
                <div className="cart-items-header">
                  <span>{cartItems.length} item{cartItems.length !== 1 ? 's' : ''} in cart</span>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={clearCart}>Clear all</button>
                </div>
                <div className="cart-items-list">
                  {cartItems.map(item => {
                    const style = getItemStyle(item.itemName);
                    const avail = item.availableQuantity ?? (item.totalQuantity - item.allocatedQuantity);
                    return (
                      <div key={item._id} className="cart-item fade-in">
                        <div className="cart-item-icon" style={{ background: style.bg }}>{style.icon}</div>
                        <div className="cart-item-info">
                          <div className="cart-item-name">{item.itemName}</div>
                          <div className="cart-item-meta">{item.unit} / household · {formatMonth(item.month, item.year)}</div>
                          <div className="cart-item-avail">{avail} {item.unit} available</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                          <div className="cart-item-price">
                            {item.pricePerUnit > 0 ? formatRupees(item.pricePerUnit) : <span style={{ color: 'var(--emerald)' }}>Free</span>}
                          </div>
                          <button className="cart-item-remove" onClick={() => removeFromCart(item._id)}>✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="cart-summary card">
                <div className="cart-summary-title">Order Summary</div>
                <div className="cart-summary-period"><span>Period</span><strong>{formatMonth(month, year)}</strong></div>
                <div className="cart-summary-items">
                  {cartItems.map(item => {
                    const style = getItemStyle(item.itemName);
                    return (
                      <div key={item._id} className="cart-summary-row">
                        <span>{style.icon} {item.itemName}</span>
                        <span className="cart-item-price-sm">{item.pricePerUnit > 0 ? formatRupees(item.pricePerUnit) : 'Free'}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-summary-divider" />
                <div className="cart-summary-total"><span>Total items</span><strong>{cartItems.length}</strong></div>
                {totalAmount > 0 && (
                  <div className="cart-total-amount">
                    <span>Total Amount</span>
                    <strong>{formatRupees(totalAmount)}</strong>
                  </div>
                )}
                <button className="btn btn-gold cart-checkout-btn" onClick={() => setStep(2)}>
                  Choose Pickup Slot →
                </button>
                <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 8 }} onClick={() => navigate('/shop')}>
                  ← Continue Shopping
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── STEP 2: Slot Picker ── */}
      {step === 2 && (
        <div className="slot-picker-layout">
          <div className="slot-picker-left">
            <div className="slot-picker-heading">Select your pickup week</div>
            <div className="slot-picker-info">
              Choose when you will collect your ration. You <strong>must</strong> collect before the deadline or your booking will be automatically cancelled.
            </div>
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120 }} />)}
              </div>
            ) : (
              <div className="slot-cards-grid">
                {slotOptions.map(slot => (
                  <SlotCard key={slot.slotNumber} slot={slot} selected={selectedSlot === slot.slotNumber} onSelect={setSelectedSlot} />
                ))}
              </div>
            )}
            <button className="btn btn-outline btn-sm" style={{ marginTop: 16 }} onClick={() => setStep(1)}>← Back to Cart</button>
          </div>

          <div className="slot-booking-summary card">
            <div className="cart-summary-title">Booking Summary</div>
            <div className="sbs-items">
              {cartItems.map(item => {
                const style = getItemStyle(item.itemName);
                return (
                  <div key={item._id} className="sbs-item">
                    <span>{style.icon} {item.itemName}</span>
                    <span className="cart-item-price-sm">{item.pricePerUnit > 0 ? formatRupees(item.pricePerUnit) : 'Free'}</span>
                  </div>
                );
              })}
            </div>
            <div className="cart-summary-divider" />
            {totalAmount > 0 && (
              <div className="cart-total-amount"><span>Total Amount</span><strong>{formatRupees(totalAmount)}</strong></div>
            )}

            {selectedSlot ? (
              <>
                {(() => {
                  const s = slotOptions.find(s => s.slotNumber === selectedSlot);
                  const daysLeft = getDaysLeft(s?.pickupDeadline);
                  return (
                    <div className="sbs-slot-preview">
                      <div className="sbs-slot-label">Slot {selectedSlot}</div>
                      <div className="sbs-slot-deadline">Pickup by: <strong>{formatDeadline(s?.pickupDeadline)}</strong></div>
                      <div className="sbs-slot-days" style={{ color: daysLeft <= 2 ? 'var(--rose)' : daysLeft <= 4 ? 'var(--amber)' : 'var(--emerald)' }}>
                        {daysLeft > 0 ? `${daysLeft} days to collect` : 'Last day today!'}
                      </div>
                    </div>
                  );
                })()}
                <div className="sbs-warning">⚠ If not collected by the deadline, this booking will be <strong>automatically cancelled</strong>.</div>
                <button className="btn btn-gold cart-checkout-btn" onClick={handleBookAll} disabled={booking}>
                  {booking ? <><span className="spinner" /> Confirming…</> : `Confirm Booking →`}
                </button>
              </>
            ) : (
              <div className="sbs-no-slot">← Select a slot on the left to continue</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
