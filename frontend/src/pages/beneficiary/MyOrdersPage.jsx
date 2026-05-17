import { useState, useEffect } from 'react';
import { bookingAPI } from '../../services/api';
import { formatMonth, formatDate, formatDateTime, getStatusBadgeClass } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './MyOrders.css';

const STATUS_STEPS = ['Pending', 'Ready', 'Picked Up'];

function getDaysLeft(deadlineStr) {
  if (!deadlineStr) return null;
  const diff = Math.ceil((new Date(deadlineStr) - new Date()) / (1000 * 60 * 60 * 24));
  return diff;
}

function DeadlineBanner({ slot }) {
  if (slot.status === 'Picked Up' || slot.status === 'Cancelled') return null;
  const daysLeft = getDaysLeft(slot.pickupDeadline);
  if (daysLeft === null) return null;

  const isExpired = daysLeft < 0;
  const isUrgent  = daysLeft >= 0 && daysLeft <= 2;
  const isWarning = daysLeft > 2 && daysLeft <= 5;

  if (isExpired) {
    return (
      <div className="deadline-banner deadline-expired">
        ❌ Deadline passed — this booking will be cancelled automatically
      </div>
    );
  }
  if (isUrgent) {
    return (
      <div className="deadline-banner deadline-urgent">
        ⚠ Only {daysLeft} day{daysLeft !== 1 ? 's' : ''} left to collect! Pickup by {formatDate(slot.pickupDeadline)}
      </div>
    );
  }
  if (isWarning) {
    return (
      <div className="deadline-banner deadline-warning">
        🕐 {daysLeft} days remaining · Pickup by {formatDate(slot.pickupDeadline)}
      </div>
    );
  }
  return (
    <div className="deadline-banner deadline-ok">
      ✓ Pickup by {formatDate(slot.pickupDeadline)} · {daysLeft} days remaining
    </div>
  );
}

function SlotCard({ slot }) {
  const stepIdx    = STATUS_STEPS.indexOf(slot.status);
  const isCancelled = slot.status === 'Cancelled';
  const items       = slot.inventoryItems?.length > 0
    ? slot.inventoryItems
    : slot.inventoryId ? [slot.inventoryId] : [];

  return (
    <div className={`order-card ${isCancelled ? 'order-card-cancelled' : ''} fade-in`}>
      <div className="order-card-head">
        <div>
          <div className="order-month">{formatMonth(slot.month, slot.year)}</div>
          <div className="order-slot-num">Slot {slot.slotNumber || 1}</div>
          <div className="order-items-list">
            {items.map((inv, i) => (
              <span key={i} className="order-item-tag">
                {inv?.itemName} ({inv?.unit})
              </span>
            ))}
          </div>
        </div>
        <span className={getStatusBadgeClass(slot.status)}>{slot.status}</span>
      </div>

      {/* Deadline banner */}
      <DeadlineBanner slot={slot} />

      {/* Timeline */}
      {!isCancelled && (
        <div className="order-timeline">
          {STATUS_STEPS.map((step, i) => (
            <div key={step} className={`otl-step ${i < stepIdx ? 'done' : ''} ${i === stepIdx ? 'active' : ''}`}>
              <div className="otl-dot">
                {i < stepIdx && <span className="otl-check">✓</span>}
              </div>
              {i < STATUS_STEPS.length - 1 && (
                <div className={`otl-line ${i < stepIdx ? 'done' : ''}`} />
              )}
              <div className="otl-label">{step}</div>
            </div>
          ))}
        </div>
      )}

      <div className="order-meta">
        <div className="order-meta-item">
          <span className="order-meta-label">Booked</span>
          <span className="order-meta-value">{formatDateTime(slot.bookedAt)}</span>
        </div>
        {slot.pickupDeadline && (
          <div className="order-meta-item">
            <span className="order-meta-label">Pickup deadline</span>
            <span className="order-meta-value" style={{
              color: getDaysLeft(slot.pickupDeadline) <= 2 ? 'var(--rose)' : 'var(--text-secondary)',
              fontWeight: getDaysLeft(slot.pickupDeadline) <= 2 ? 600 : 400,
            }}>
              {formatDate(slot.pickupDeadline)}
            </span>
          </div>
        )}
        {slot.pickedUpAt && (
          <div className="order-meta-item">
            <span className="order-meta-label">Collected</span>
            <span className="order-meta-value" style={{ color: 'var(--emerald)' }}>
              {formatDateTime(slot.pickedUpAt)}
            </span>
          </div>
        )}
        {slot.notes && (
          <div className="order-meta-item">
            <span className="order-meta-label">Note</span>
            <span className="order-meta-value">{slot.notes}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MyOrdersPage() {
  const [slots,   setSlots]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('all');

  useEffect(() => {
    bookingAPI.getMine()
      .then(({ data }) => setSlots(data.data.slots))
      .catch(() => toast.error('Failed to load bookings.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? slots : slots.filter(s => s.status === filter);
  const counts   = slots.reduce((acc, s) => { acc[s.status] = (acc[s.status] || 0) + 1; return acc; }, {});

  const FILTERS = [
    { key: 'all',        label: 'All',       count: slots.length },
    { key: 'Pending',    label: 'Pending',   count: counts['Pending']   || 0 },
    { key: 'Ready',      label: 'Ready',     count: counts['Ready']     || 0 },
    { key: 'Picked Up',  label: 'Picked Up', count: counts['Picked Up'] || 0 },
    { key: 'Cancelled',  label: 'Cancelled', count: counts['Cancelled'] || 0 },
  ];

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>My Orders</h1>
        <p>Your complete ration booking history</p>
      </div>

      <div className="orders-filters">
        {FILTERS.map(f => (
          <button
            key={f.key}
            className={`orders-filter-btn ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            {f.count > 0 && <span className="orders-filter-count">{f.count}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="orders-grid">
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 220 }} />)}
        </div>
      ) : filtered.length > 0 ? (
        <div className="orders-grid">
          {filtered.map(slot => <SlotCard key={slot._id} slot={slot} />)}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3>No bookings found</h3>
          <p>{filter === 'all' ? "You haven't made any bookings yet." : `No bookings with status "${filter}".`}</p>
        </div>
      )}
    </div>
  );
}
