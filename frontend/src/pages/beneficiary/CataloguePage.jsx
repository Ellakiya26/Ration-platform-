import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { inventoryAPI, bookingAPI } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { formatMonth, currentMonthYear, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './CataloguePage.css';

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

function ProductCard({ item, alreadyBooked, inCart, onAddToCart, onRemoveFromCart }) {
  const style      = getItemStyle(item.itemName);
  const total      = item.totalQuantity || 0;
  const alloc      = item.allocatedQuantity || 0;
  const avail      = item.availableQuantity ?? (total - alloc);
  const pct        = total > 0 ? Math.round((alloc / total) * 100) : 0;
  const outOfStock = avail <= 0;
  const lowStock   = avail > 0 && avail <= 20;

  return (
    <div className={`product-card ${outOfStock ? 'product-card-out' : ''} ${inCart ? 'product-card-incart' : ''}`}>
      {outOfStock   && <div className="product-badge product-badge-out">Out of Stock</div>}
      {lowStock && !outOfStock && <div className="product-badge product-badge-low">Only {avail} left</div>}
      {alreadyBooked && <div className="product-badge product-badge-booked">✓ Booked</div>}
      {inCart && !alreadyBooked && <div className="product-badge product-badge-incart">🛒 In Cart</div>}

      <div className="product-icon-wrap" style={{ background: style.bg }}>
        <div className="product-icon">{style.icon}</div>
        <div className="product-icon-glow" style={{ background: style.color }} />
      </div>

      <div className="product-info">
        <div className="product-name">{item.itemName}</div>
        <div className="product-meta">
          <span className="product-unit">{item.unit} / household</span>
          <span className="product-period">{formatMonth(item.month, item.year)}</span>
        </div>
        {item.description && <div className="product-desc">{item.description}</div>}
        <div className="product-stock">
          <div className="product-stock-row">
            <span>Availability</span>
            <span style={{
              color: outOfStock ? 'var(--rose)' : lowStock ? 'var(--amber)' : 'var(--emerald)',
              fontWeight: 600,
            }}>
              {outOfStock ? 'Exhausted' : `${avail} ${item.unit} left`}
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

      <div className="product-action">
        {alreadyBooked ? (
          <button className="btn product-btn-booked" disabled>
            <span>✓</span> Already Booked This Month
          </button>
        ) : outOfStock ? (
          <button className="btn product-btn-disabled" disabled>Unavailable</button>
        ) : inCart ? (
          <button className="btn product-btn-remove" onClick={() => onRemoveFromCart(item._id)}>
            ✕ Remove from Cart
          </button>
        ) : (
          <button className="btn product-btn-book" onClick={() => onAddToCart(item)}>
            🛒 Add to Cart
          </button>
        )}
      </div>
    </div>
  );
}

export default function CataloguePage() {
  const navigate = useNavigate();
  const { month, year } = currentMonthYear();
  const { cartItems, addToCart, removeFromCart, isInCart } = useCart();

  const [items,   setItems]   = useState([]);
  const [mySlots, setMySlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  useEffect(() => {
    Promise.all([inventoryAPI.getAll(), bookingAPI.getMine()])
      .then(([invRes, bookRes]) => {
        setItems(invRes.data.data.items);
        setMySlots(bookRes.data.data.slots);
      })
      .catch(() => toast.error('Failed to load catalogue.'))
      .finally(() => setLoading(false));
  }, []);

  const hasBookedThisMonth = mySlots.some(
    s => s.month === month && s.year === year && s.status !== 'Cancelled'
  );

  const filtered = items.filter(i =>
    i.itemName.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddToCart = (item) => {
    addToCart(item);
    toast.success(`${item.itemName} added to cart!`);
  };

  const handleRemoveFromCart = (itemId) => {
    removeFromCart(itemId);
    toast(`Item removed from cart`, { icon: '🗑' });
  };

  return (
    <div className="catalogue-page">
      <div className="catalogue-hero">
        <div className="catalogue-hero-content">
          <div className="catalogue-hero-label">Monthly Ration · {formatMonth(month, year)}</div>
          <h1 className="catalogue-hero-title">Your Ration Store</h1>
          <p className="catalogue-hero-sub">
            Add items to your cart and book all of them in one single slot.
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="catalogue-count">
            {loading ? '—' : `${filtered.length} item${filtered.length !== 1 ? 's' : ''}`}
          </div>
          {cartItems.length > 0 && (
            <button
              className="btn btn-gold btn-sm"
              onClick={() => navigate('/cart')}
            >
              🛒 View Cart ({cartItems.length})
            </button>
          )}
        </div>
      </div>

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
            <p>{search ? `No items match "${search}".` : 'No inventory configured yet.'}</p>
          </div>
        ) : (
          <div className="catalogue-grid">
            {filtered.map((item, i) => (
              <div key={item._id} className="fade-in" style={{ animationDelay: `${i * 0.06}s` }}>
                <ProductCard
                  item={item}
                  alreadyBooked={hasBookedThisMonth}
                  inCart={isInCart(item._id)}
                  onAddToCart={handleAddToCart}
                  onRemoveFromCart={handleRemoveFromCart}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating cart bar */}
      {cartItems.length > 0 && !hasBookedThisMonth && (
        <div className="cart-float-bar">
          <div className="cart-float-info">
            <span className="cart-float-count">{cartItems.length}</span>
            <span>item{cartItems.length !== 1 ? 's' : ''} in cart</span>
            <span className="cart-float-items">
              {cartItems.map(i => getItemStyle(i.itemName).icon).join(' ')}
            </span>
          </div>
          <button className="btn btn-gold" onClick={() => navigate('/cart')}>
            View Cart & Book →
          </button>
        </div>
      )}

      <div className="catalogue-info-strip">
        <div className="catalogue-info-item">
          <span className="catalogue-info-icon">🛒</span>
          <div>
            <strong>Add to cart</strong>
            <p>Select multiple ration items and book them all in one slot.</p>
          </div>
        </div>
        <div className="catalogue-info-item">
          <span className="catalogue-info-icon">📋</span>
          <div>
            <strong>One slot per month</strong>
            <p>Each household gets one booking per calendar month.</p>
          </div>
        </div>
        <div className="catalogue-info-item">
          <span className="catalogue-info-icon">🏪</span>
          <div>
            <strong>Collection centre</strong>
            <p>Visit your PDS centre when status is "Ready".</p>
          </div>
        </div>
      </div>
    </div>
  );
}
