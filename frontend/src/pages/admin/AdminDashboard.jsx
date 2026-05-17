import { useState, useEffect } from 'react';
import { bookingAPI, inventoryAPI } from '../../services/api';
import { formatMonth, formatDate, getStatusBadgeClass, currentMonthYear } from '../../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import toast from 'react-hot-toast';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const [stats, setStats]         = useState(null);
  const [recentSlots, setRecent]  = useState([]);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading]     = useState(true);
  const { month, year }           = currentMonthYear();

  useEffect(() => {
    Promise.all([bookingAPI.getStats(), bookingAPI.getAll({ month, year }), inventoryAPI.getCurrent()])
      .then(([sRes, bRes, iRes]) => {
        setStats(sRes.data.data);
        setRecent(bRes.data.data.slots.slice(0, 8));
        setInventory(iRes.data.data.item);
      })
      .catch(() => toast.error('Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  const chartData = stats ? [
    { name: 'Pending',   value: stats.statusBreakdown?.Pending   || 0, color: '#d97706' },
    { name: 'Ready',     value: stats.statusBreakdown?.Ready     || 0, color: '#0284c7' },
    { name: 'Picked Up', value: stats.statusBreakdown?.['Picked Up'] || 0, color: '#0f8a5f' },
    { name: 'Cancelled', value: stats.statusBreakdown?.Cancelled || 0, color: '#c0392b' },
  ] : [];

  const alloc = inventory ? (inventory.allocatedQuantity / inventory.totalQuantity) * 100 : 0;

  if (loading) return (
    <div className="page">
      <div className="page-header"><div className="skeleton" style={{ height: 32, width: 200 }} /></div>
      <div className="grid-4 mb-24">
        {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 100 }} />)}
      </div>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>Admin Overview</h1>
        <p>Distribution summary · {formatMonth(month, year)}</p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="stat-card-label">Total Bookings</div>
          <div className="stat-card-value">{stats?.totalBookings ?? 0}</div>
          <div className="stat-card-sub">{formatMonth(month, year)}</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '3px solid var(--amber)' }}>
          <div className="stat-card-label">Pending</div>
          <div className="stat-card-value" style={{ color: 'var(--amber)' }}>
            {stats?.statusBreakdown?.Pending ?? 0}
          </div>
          <div className="stat-card-sub">Awaiting preparation</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '3px solid var(--sky)' }}>
          <div className="stat-card-label">Ready</div>
          <div className="stat-card-value" style={{ color: 'var(--sky)' }}>
            {stats?.statusBreakdown?.Ready ?? 0}
          </div>
          <div className="stat-card-sub">Awaiting pickup</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '3px solid var(--emerald)' }}>
          <div className="stat-card-label">Picked Up</div>
          <div className="stat-card-value" style={{ color: 'var(--emerald)' }}>
            {stats?.statusBreakdown?.['Picked Up'] ?? 0}
          </div>
          <div className="stat-card-sub">Successfully distributed</div>
        </div>
      </div>

      <div className="admin-db-grid">
        {/* Chart */}
        <div className="card admin-chart-card">
          <div className="admin-card-head">
            <h2 className="db-section-title">Status breakdown</h2>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{formatMonth(month, year)}</span>
          </div>
          {chartData.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13 }}
                  cursor={{ fill: 'var(--surface-3)' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <p>No bookings this month yet.</p>
            </div>
          )}
        </div>

        {/* Inventory */}
        <div className="card admin-inv-card">
          <div className="admin-card-head">
            <h2 className="db-section-title">Inventory status</h2>
          </div>
          {inventory ? (
            <div className="admin-inv-content">
              <div className="admin-inv-name">{inventory.itemName}</div>
              <div className="admin-inv-row">
                <span>Total</span><strong>{inventory.totalQuantity} {inventory.unit}</strong>
              </div>
              <div className="admin-inv-row">
                <span>Allocated</span>
                <strong style={{ color: 'var(--amber)' }}>{inventory.allocatedQuantity} {inventory.unit}</strong>
              </div>
              <div className="admin-inv-row">
                <span>Available</span>
                <strong style={{ color: 'var(--emerald)' }}>{inventory.availableQuantity} {inventory.unit}</strong>
              </div>
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6, color: 'var(--text-muted)' }}>
                  <span>Allocation progress</span>
                  <span>{Math.round(alloc)}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${alloc}%`,
                    background: alloc > 90 ? 'var(--rose)' : alloc > 70 ? 'var(--amber)' : 'var(--emerald)'
                  }} />
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '32px 0' }}>
              <p>No inventory set for this month.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="admin-card-head" style={{ padding: '20px 20px 0' }}>
          <h2 className="db-section-title">Recent bookings</h2>
          <a href="/admin/bookings" className="btn btn-ghost btn-sm">View all →</a>
        </div>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Beneficiary</th>
                <th>Ration Card</th>
                <th>Item</th>
                <th>Booked</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentSlots.length > 0 ? recentSlots.map(slot => (
                <tr key={slot._id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{slot.userId?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{slot.userId?.email}</div>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{slot.userId?.rationCardNumber}</td>
                  <td>{slot.inventoryId?.itemName}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{formatDate(slot.bookedAt)}</td>
                  <td><span className={getStatusBadgeClass(slot.status)}>{slot.status}</span></td>
                </tr>
              )) : (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>No bookings this month.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
