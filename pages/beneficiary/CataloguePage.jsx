import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { inventoryAPI, bookingAPI } from '../../services/api';
import { formatMonth, currentMonthYear, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './CataloguePage.css';

const ITEM_ICONS = {
  rice:    { icon: '🌾', color: '#f59e0b', bg: '#fef3c7' },
  wheat:   { icon: '🌿', color: '#84cc16', bg: '#f7fee7' },
  sugar:   { icon: '🍬', color: '#ec4899', bg: '#fdf2f8' },
  oil:     { icon: '🫙', color: '#f97316', bg: '#fff7ed' },
  dal:     { icon: '🫘', color: '#a78bfa', bg: '#f5f3ff' },
  salt:    { icon: '🧂', color: '#64748b', bg: '#f8fafc' },
  kerosene:{ icon: '⚗',  color: '#06b6d4', bg: '#ecfeff' },
  milk:    { icon: '🥛', color: '#60a5fa', bg: '#eff6ff' },
  default: { icon: '📦', color: '#6366f1', bg: '#eef2ff' },
};

function getItemStyle(name = '') {
  const key = Object.keys(ITEM_ICONS).find(k => name.toLowerCase().includes(k));
  return ITEM_ICONS[key] || ITEM_ICONS.default;
}

function ProductCard({ item, alreadyBooked, onBook, booking }) {
  const style     = getItemStyle(item.itemName);
  const pct       = item.totalQuantity > 0 ? Math.round((item.allocatedQuantity / item.totalQuantity) * 100) : 0;
  const stockLeft = item.availableQuantity;
  const outOfStock= stockLeft <= 0;
  const lowStock  = stockLeft > 0 && stockLeft <= 20;

  return (
    <div className={`product-card ${outOfStock ? 'product-card-out' : ''}`}>
      {/* Stock badge */}
      {outOfStock  && <div className="product-badge product-badge-out">Out of Stock</div>}
      {lowStock    && <div className="product-badge product-badge-low">Only {stockLeft} left</div>}
      {alreadyBooked && <div className="product-badge product-badge-booked">✓ Booked</div>}

      {/* Icon area */}
      <div className="product-icon-wrap" style={{ background: style.bg }}>
        <div className="product-icon">{style.icon}</div>
        <div className="product-icon-glow" style={{ background: style.color }} />
      </div>

      {/* Info */}
      <div className="product-info">
        <div className="product-name">{item.itemName}</div>
        <div className="product-meta">
          <span className="product-unit">{item.unit} / household</span>
          <span className="product-period">{formatMonth(item.month, item.year)}</span>
        </div>

        {item.description && (
          <div className="product-desc">{item.description}</div>
        )}

        {/* Stock meter */}
        <div className="product-stock">
          <div className="product-stock-row">
            <span>Availability</span>
            <span style={{ color: outOfStock ? 'var(--rose)' : lowStock ? 'var(--amber)' : 'var(--emerald)', fontWeight: 600 }}>
              {outOfStock ? 'Exhausted' : `${stockLeft} ${item.unit} left`}
            </span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{
              width: `${100 - pct}%`,
              background: outOfStock ? 'var(--rose)' : lowStock ? 'var(--amber)' : 'var(--emerald)',
            }} />
          </div>
        </div>
      </div>

      {/* Action */}
      <div className="product-action">
        {alreadyBooked ? (
          <button className="btn product-btn-booked" disabled>
            <span>✓</span> Already Booked
          </button>
        ) : outOfStock ? (
          <button className="btn product-btn-disabled" disabled>
            Unavailable
          </button>
        ) : (
          <button
            className="btn product-btn-book"
            onClick={() => onBook(item)}
            disabled={booking}
          >
            {booking ? <><span className="spinner" /> Booking…</> : <>Book My Slot →</>}
          </button>
        )}
      </div>
    </div>
  );
}

function ConfirmModal({ item, onConfirm, onClose, loading }) {
  const style = getItemStyle(item.itemName);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="confirm-modal-top" style={{ background: style.bg }}>
          <div className="confirm-icon">{style.icon}</div>
        </div>
        <div className="modal-body" style={{ textAlign: 'center', paddingTop: 8 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 8 }}>
            Confirm your booking
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6 }}>
            You are about to book your monthly ration slot for
          </p>
          <div className="confirm-item-name">{item.itemName}</div>
          <div className="confirm-period">{formatMonth(item.month, item.year)}</div>

          <div className="confirm-info-box">
            <div className="confirm-info-row">
              <span>Allocation per household</span>
              <strong>1 slot / {item.unit}</strong>
            </div>
            <div className="confirm-info-row">
              <span>Available slots</span>
              <strong style={{ color: 'var(--emerald)' }}>{item.availableQuantity}</strong>
            </div>
            <div className="confirm-info-row">
              <span>Monthly limit</span>
              <strong>1 booking per month</strong>
            </div>
          </div>

          <p style={{ fontSize: 12, color: 'var(--text-hint)', marginTop: 12 }}>
            This action cannot be undone. Your slot will be marked as Pending until the officer prepares it.
          </p>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button className="btn btn-outline" onClick={onClose} disabled={loading}>Cancel</button>
          <button className="btn product-btn-book" style={{ minWidth: 160 }} onClick={onConfirm} disabled={loading}>
            {loading ? <><span className="spinner" /> Confirming…</> : 'Confirm Booking'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CataloguePage() {
  const navigate = useNavigate();
  const { month, year } = currentMonthYear();

  const [items,       setItems]      = useState([]);
  const [mySlots,     setMySlots]    = useState([]);
  const [loading,     setLoading]    = useState(true);
  const [booking,     setBooking]    = useState(false);
  const [confirmItem, setConfirmItem]= useState(null);
  const [search,      setSearch]     = useState('');

  useEffect(() => {
    Promise.all([
      inventoryAPI.getAll({ month, year }),
      bookingAPI.getMine(),
    ])
      .then(([invRes, bookRes]) => {
        setItems(invRes.data.data.items);
        setMySlots(bookRes.data.data.slots);
      })
      .catch(() => toast.error('Failed to load catalogue.'))
      .finally(() => setLoading(false));
  }, []);

  const bookedInventoryIds = new Set(
    mySlots
      .filter(s => s.month === month && s.year === year && s.status !== 'Cancelled')
      .map(s => s.inventoryId?._id || s.inventoryId)
  );

  const handleBook = async () => {
    if (!confirmItem) return;
    setBooking(true);
    try {
      await bookingAPI.create();
      toast.success(`🎉 Slot booked for ${confirmItem.itemName}!`);
      setMySlots(prev => [...prev, {
        inventoryId: confirmItem,
        month, year,
        status: 'Pending',
        bookedAt: new Date(),
      }]);
      setConfirmItem(null);
      setTimeout(() => navigate('/my-orders'), 1500);
    } catch (err) {
      toast.error(apiError(err));
      setConfirmItem(null);
    } finally {
      setBooking(false);
    }
  };

  const filtered = items.filter(i =>
    i.itemName.toLowerCase().includes(search.toLowerCase())
  );

  const hasBookedThisMonth = mySlots.some(
    s => s.month === month && s.year === year && s.status !== 'Cancelled'
  );

  return (
    <div className="catalogue-page">
      {/* Hero banner */}
      <div className="catalogue-hero">
        <div className="catalogue-hero-content">
          <div className="catalogue-hero-label">
            Monthly Ration · {formatMonth(month, year)}
          </div>
          <h1 className="catalogue-hero-title">Your Ration Store</h1>
          <p className="catalogue-hero-sub">
            Browse available ration items and book your monthly allocation in one click.
          </p>
          {hasBookedThisMonth && (
            <div className="catalogue-booked-banner">
              <span>✓</span>
              You have already booked your slot this month.
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/my-orders')}>
                View order →
              </button>
            </div>
          )}
        </div>
        <div className="catalogue-hero-pattern" aria-hidden />
      </div>

      {/* Search + filter bar */}
      <div className="catalogue-toolbar">
        <div className="catalogue-search-wrap">
          <span className="catalogue-search-icon">🔍</span>
          <input
            className="catalogue-search"
            placeholder="Search ration items…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="catalogue-count">
          {loading ? '—' : `${filtered.length} item${filtered.length !== 1 ? 's' : ''} available`}
        </div>
      </div>

      {/* Products grid */}
      <div className="catalogue-body">
        {loading ? (
          <div className="catalogue-grid">
            {[1,2,3,4].map(i => (
              <div key={i} className="product-card-skeleton">
                <div className="skeleton" style={{ height: 140, borderRadius: '12px 12px 0 0' }} />
                <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="skeleton" style={{ height: 22, width: '60%' }} />
                  <div className="skeleton" style={{ height: 14, width: '40%' }} />
                  <div className="skeleton" style={{ height: 8 }} />
                  <div className="skeleton" style={{ height: 40, marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🛒</div>
            <h3>No items found</h3>
            <p>
              {search
                ? `No ration items match "${search}".`
                : 'No inventory has been configured for this month yet. Check back soon.'}
            </p>
          </div>
        ) : (
          <div className="catalogue-grid">
            {filtered.map((item, i) => (
              <div key={item._id} style={{ animationDelay: `${i * 0.06}s` }} className="fade-in">
                <ProductCard
                  item={item}
                  alreadyBooked={bookedInventoryIds.has(item._id)}
                  onBook={setConfirmItem}
                  booking={booking}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info strip */}
      <div className="catalogue-info-strip">
        <div className="catalogue-info-item">
          <span className="catalogue-info-icon">📋</span>
          <div>
            <strong>One slot per month</strong>
            <p>Each household is entitled to one booking per calendar month.</p>
          </div>
        </div>
        <div className="catalogue-info-item">
          <span className="catalogue-info-icon">🔔</span>
          <div>
            <strong>Status updates</strong>
            <p>Your slot status updates to "Ready" when your ration is prepared.</p>
          </div>
        </div>
        <div className="catalogue-info-item">
          <span className="catalogue-info-icon">🏪</span>
          <div>
            <strong>Collection centre</strong>
            <p>Visit your assigned PDS centre to collect when status is "Ready".</p>
          </div>
        </div>
      </div>

      {/* Confirm modal */}
      {confirmItem && (
        <ConfirmModal
          item={confirmItem}
          onConfirm={handleBook}
          onClose={() => setConfirmItem(null)}
          loading={booking}
        />
      )}
    </div>
  );
}
