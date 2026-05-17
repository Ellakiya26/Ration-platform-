import { useState, useEffect, useCallback } from 'react';
import { bookingAPI } from '../../services/api';
import {
  formatMonth, formatDate, formatDateTime,
  getStatusBadgeClass, currentMonthYear, MONTHS, apiError
} from '../../utils/helpers';
import toast from 'react-hot-toast';
import './AdminBookings.css';

const STATUSES = ['All', 'Pending', 'Ready', 'Picked Up', 'Cancelled'];

const TRANSITIONS = {
  Pending:    [{ label: 'Mark Ready',     value: 'Ready',     cls: 'btn-primary btn-sm' },
               { label: 'Cancel',         value: 'Cancelled', cls: 'btn-danger btn-sm'  }],
  Ready:      [{ label: 'Mark Picked Up', value: 'Picked Up', cls: 'btn-gold btn-sm'    },
               { label: 'Cancel',         value: 'Cancelled', cls: 'btn-danger btn-sm'  }],
  'Picked Up': [],
  Cancelled:   [],
};

function StatusModal({ slot, onClose, onUpdated }) {
  const [loading, setLoading] = useState(false);
  const [notes,   setNotes]   = useState('');
  const actions = TRANSITIONS[slot.status] || [];

  const doUpdate = async (status) => {
    setLoading(true);
    try {
      const { data } = await bookingAPI.updateStatus(slot._id, { status, notes });
      toast.success(`Slot updated to "${status}"`);
      onUpdated(data.data.slot);
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Update slot status</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              {slot.userId?.name} · {formatMonth(slot.month, slot.year)}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="sm-info-grid">
            <div className="sm-info-item">
              <span className="sm-info-label">Ration card</span>
              <span className="sm-info-value mono">{slot.userId?.rationCardNumber}</span>
            </div>
            <div className="sm-info-item">
              <span className="sm-info-label">Item</span>
              <span className="sm-info-value">{slot.inventoryId?.itemName}</span>
            </div>
            <div className="sm-info-item">
              <span className="sm-info-label">Current status</span>
              <span className={getStatusBadgeClass(slot.status)}>{slot.status}</span>
            </div>
            <div className="sm-info-item">
              <span className="sm-info-label">Booked on</span>
              <span className="sm-info-value">{formatDate(slot.bookedAt)}</span>
            </div>
          </div>

          {actions.length > 0 && (
            <div className="form-group">
              <label className="form-label">Officer note (optional)</label>
              <input
                className="form-input"
                placeholder="Add a note about this update…"
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
          {actions.length === 0 ? (
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>No further actions available</span>
          ) : (
            actions.map(action => (
              <button
                key={action.value}
                className={`btn ${action.cls}`}
                onClick={() => doUpdate(action.value)}
                disabled={loading}
              >
                {loading ? <span className="spinner" /> : action.label}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminBookingsPage() {
  const now = currentMonthYear();
  const [slots,    setSlots]   = useState([]);
  const [loading,  setLoading] = useState(true);
  const [selected, setSelected]= useState(null);
  const [filters,  setFilters] = useState({ status: 'All', month: now.month, year: now.year, search: '' });

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.month) params.month = filters.month;
      if (filters.year)  params.year  = filters.year;
      const { data } = await bookingAPI.getAll(params);
      setSlots(data.data.slots);
    } catch {
      toast.error('Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.month, filters.year]);

  useEffect(() => { fetchSlots(); }, [fetchSlots]);

  const handleUpdated = (updated) =>
    setSlots(prev => prev.map(s => s._id === updated._id ? updated : s));

  const handleFilterChange = (key, value) =>
    setFilters(prev => ({ ...prev, [key]: value }));

  const filtered = filters.search
    ? slots.filter(s =>
        s.userId?.name?.toLowerCase().includes(filters.search.toLowerCase()) ||
        s.userId?.rationCardNumber?.toLowerCase().includes(filters.search.toLowerCase()) ||
        s.userId?.email?.toLowerCase().includes(filters.search.toLowerCase())
      )
    : slots;

  const years = Array.from({ length: 4 }, (_, i) => now.year - i);

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>All Bookings</h1>
        <p>Manage and update beneficiary slot statuses</p>
      </div>

      {/* Filters */}
      <div className="card ab-filters">
        <div className="ab-filter-row">
          <div className="form-group" style={{ flex: 2 }}>
            <label className="form-label">Search</label>
            <input
              className="form-input"
              placeholder="Name, email or ration card…"
              value={filters.search}
              onChange={e => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Month</label>
            <select className="form-input" value={filters.month}
              onChange={e => handleFilterChange('month', Number(e.target.value))}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Year</label>
            <select className="form-input" value={filters.year}
              onChange={e => handleFilterChange('year', Number(e.target.value))}>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className="ab-status-tabs">
          {STATUSES.map(s => (
            <button
              key={s}
              className={`ab-status-tab ${filters.status === s ? 'active' : ''}`}
              onClick={() => handleFilterChange('status', s)}
            >
              {s}
              {s !== 'All' && (
                <span className="ab-tab-count">
                  {slots.filter(sl => sl.status === s).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="card" style={{ overflow: 'hidden', marginTop: 16 }}>
        <div className="ab-table-header">
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {loading ? 'Loading…' : `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`}
          </span>
          <button className="btn btn-outline btn-sm" onClick={fetchSlots}>↻ Refresh</button>
        </div>

        {loading ? (
          <div style={{ padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 52 }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3>No bookings found</h3>
            <p>Try adjusting the filters.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Beneficiary</th>
                  <th>Ration Card</th>
                  <th>Item</th>
                  <th>Family</th>
                  <th>Booked</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(slot => (
                  <tr key={slot._id}>
                    <td>
                      <div className="ab-user-cell">
                        <div className="ab-user-avatar">
                          {slot.userId?.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500 }}>{slot.userId?.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{slot.userId?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mono-sm">{slot.userId?.rationCardNumber}</span>
                    </td>
                    <td>{slot.inventoryId?.itemName}</td>
                    <td style={{ textAlign: 'center' }}>{slot.userId?.familySize || 1}</td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDate(slot.bookedAt)}
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(slot.status)}>{slot.status}</span>
                    </td>
                    <td>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelected(slot)}
                      >
                        Manage →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <StatusModal
          slot={selected}
          onClose={() => setSelected(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}
