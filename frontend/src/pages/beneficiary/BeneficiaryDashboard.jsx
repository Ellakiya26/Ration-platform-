import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI, inventoryAPI } from '../../services/api';
import { formatMonth, formatDate, getStatusBadgeClass, currentMonthYear } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './BeneficiaryDashboard.css';

export default function BeneficiaryDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [slots,     setSlots]    = useState([]);
  const [inventory, setInventory]= useState(null);
  const [loading,   setLoading]  = useState(true);
  const { month, year } = currentMonthYear();
  const currentSlot = slots.find(s => s.month === month && s.year === year);
  const recent = slots.slice(0, 3);

  useEffect(() => {
    Promise.all([bookingAPI.getMine(), inventoryAPI.getCurrent()])
      .then(([bRes, iRes]) => {
        setSlots(bRes.data.data.slots);
        setInventory(iRes.data.data.item);
      })
      .catch(() => toast.error('Failed to load data.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page">
      <div className="page-header">
        <div className="skeleton" style={{ height: 32, width: 240 }} />
      </div>
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 100 }} />)}
      </div>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>Welcome back, {user.name.split(' ')[0]}</h1>
        <p>Manage your monthly ration allocation · {formatMonth(month, year)}</p>
      </div>

      <div className="grid-3" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="stat-card-label">Total Bookings</div>
          <div className="stat-card-value">{slots.length}</div>
          <div className="stat-card-sub">All time</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">This Month</div>
          <div className="stat-card-value" style={{ color: currentSlot ? 'var(--emerald)' : 'var(--navy-300)' }}>
            {currentSlot ? 'Booked' : 'None'}
          </div>
          <div className="stat-card-sub">{currentSlot ? currentSlot.status : 'No booking yet'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Family Size</div>
          <div className="stat-card-value">{user.familySize || 1}</div>
          <div className="stat-card-sub">Members</div>
        </div>
      </div>

      <div className="db-grid">
        <div className="card db-slot-card">
          <div className="db-slot-header">
            <div>
              <h2 className="db-section-title">This month's slot</h2>
              <p className="db-section-sub">{formatMonth(month, year)}</p>
            </div>
            {inventory && (
              <div className="db-inventory-badge">
                <span>{inventory.itemName}</span>
                <span className="db-inv-qty">{inventory.availableQuantity} left</span>
              </div>
            )}
          </div>

          {currentSlot ? (
            <div className="db-current-slot">
              <div className="db-slot-status-row">
                <span className={getStatusBadgeClass(currentSlot.status)}>{currentSlot.status}</span>
                <span className="db-slot-date">Booked {formatDate(currentSlot.bookedAt)}</span>
              </div>
              <div className="db-slot-item">
                {currentSlot.inventoryId?.itemName} — {currentSlot.inventoryId?.unit}
              </div>
              <div className="db-slot-timeline">
                {['Pending','Ready','Picked Up'].map((step, i) => {
                  const statuses = ['Pending','Ready','Picked Up'];
                  const currentIdx = statuses.indexOf(currentSlot.status);
                  const done   = i < currentIdx;
                  const active = i === currentIdx;
                  return (
                    <div key={step} className={`db-tl-step ${done?'done':''} ${active?'active':''}`}>
                      <div className="db-tl-dot" />
                      {i < 2 && <div className="db-tl-line" />}
                      <div className="db-tl-label">{step}</div>
                    </div>
                  );
                })}
              </div>
              {currentSlot.status === 'Picked Up' && currentSlot.pickedUpAt && (
                <div className="db-pickup-confirm">
                  Collected on {formatDate(currentSlot.pickedUpAt)}
                </div>
              )}
              <button
                className="btn btn-outline btn-sm"
                style={{ marginTop: 8, alignSelf: 'flex-start' }}
                onClick={() => navigate('/shop')}
              >
                Browse Ration Shop →
              </button>
            </div>
          ) : (
            <div className="db-no-slot">
              <div className="db-no-slot-icon">📦</div>
              <div>
                <div className="db-no-slot-title">No booking for {formatMonth(month, year)}</div>
                <div className="db-no-slot-sub">
                  {inventory
                    ? `${inventory.availableQuantity} slots available · ${inventory.itemName}`
                    : 'Inventory not yet configured for this month.'}
                </div>
              </div>
              <button className="btn btn-gold" onClick={() => navigate('/shop')}>
                Browse Ration Shop →
              </button>
            </div>
          )}
        </div>

        <div className="card db-history-card">
          <div className="db-card-head">
            <h2 className="db-section-title">Recent history</h2>
            <Link to="/my-orders" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {recent.length > 0 ? (
            <div className="db-history-list">
              {recent.map(slot => (
                <div key={slot._id} className="db-history-item">
                  <div className="db-history-left">
                    <div className="db-history-month">{formatMonth(slot.month, slot.year)}</div>
                    <div className="db-history-item-name">{slot.inventoryId?.itemName}</div>
                  </div>
                  <span className={getStatusBadgeClass(slot.status)}>{slot.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <p>No booking history yet.</p>
            </div>
          )}
        </div>
      </div>

      <div className="card db-info-card">
        <div className="db-info-icon">ℹ</div>
        <div>
          <strong>How it works:</strong> Visit the Ration Shop to browse items and book your slot once per month.
          When ready, status changes to "Ready". Visit the centre to collect — marked "Picked Up".
        </div>
      </div>
    </div>
  );
}
