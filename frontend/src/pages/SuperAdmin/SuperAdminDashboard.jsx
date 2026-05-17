import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingAPI, inventoryAPI, userAPI } from '../../services/api';
import { formatMonth, formatDate, currentMonthYear, MONTHS } from '../../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts';
import toast from 'react-hot-toast';
import './SuperAdminDashboard.css';

function formatRupees(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount || 0);
}

export default function SuperAdminDashboard() {
  const { month, year } = currentMonthYear();
  const navigate = useNavigate();

  const [stats,     setStats]     = useState(null);
  const [users,     setUsers]     = useState([]);
  const [bookings,  setBookings]  = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    Promise.all([
      bookingAPI.getStats(),
      userAPI.getAll(),
      bookingAPI.getAll({ month, year }),
      inventoryAPI.getAll({ month, year }),
    ])
      .then(([sRes, uRes, bRes, iRes]) => {
        setStats(sRes.data.data);
        setUsers(uRes.data.data.users);
        setBookings(bRes.data.data.slots);
        setInventory(iRes.data.data.items);
      })
      .catch(() => toast.error('Failed to load admin data.'))
      .finally(() => setLoading(false));
  }, []);

  const totalUsers       = users.length;
  const beneficiaries    = users.filter(u => u.role === 'beneficiary').length;
  const officers         = users.filter(u => u.role === 'officer').length;
  const admins           = users.filter(u => u.role === 'admin').length;
  const activeUsers      = users.filter(u => u.isActive).length;

  const statusChartData = stats ? [
    { name: 'Pending',   value: stats.statusBreakdown?.Pending   || 0, color: '#d97706' },
    { name: 'Ready',     value: stats.statusBreakdown?.Ready     || 0, color: '#0284c7' },
    { name: 'Picked Up', value: stats.statusBreakdown?.['Picked Up'] || 0, color: '#0f8a5f' },
    { name: 'Cancelled', value: stats.statusBreakdown?.Cancelled || 0, color: '#c0392b' },
  ] : [];

  const userPieData = [
    { name: 'Beneficiaries', value: beneficiaries, color: '#d4900a' },
    { name: 'Officers',      value: officers,      color: '#233870' },
    { name: 'Admins',        value: admins,        color: '#c0392b' },
  ].filter(d => d.value > 0);

  const TABS = ['overview', 'users', 'bookings', 'inventory'];

  if (loading) return (
    <div className="page">
      <div className="page-header"><div className="skeleton" style={{ height: 32, width: 300 }} /></div>
      <div className="grid-4 mb-24">{[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 100 }} />)}</div>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="sa-header">
        <div>
          <div className="sa-badge">⚙ Super Admin Panel</div>
          <h1>System Dashboard</h1>
          <p>Complete control over RationNet · {formatMonth(month, year)}</p>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="sa-tabs">
        {TABS.map(tab => (
          <button
            key={tab}
            className={`sa-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {activeTab === 'overview' && (
        <>
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <div className="stat-card sa-stat-primary">
              <div className="stat-card-label">Total Users</div>
              <div className="stat-card-value">{totalUsers}</div>
              <div className="stat-card-sub">{activeUsers} active accounts</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Monthly Bookings</div>
              <div className="stat-card-value">{stats?.totalBookings || 0}</div>
              <div className="stat-card-sub">{formatMonth(month, year)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Total Revenue</div>
              <div className="stat-card-value" style={{ fontSize: 24, color: 'var(--emerald)' }}>
                {formatRupees(stats?.totalRevenue || 0)}
              </div>
              <div className="stat-card-sub">This month (non-cancelled)</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Picked Up</div>
              <div className="stat-card-value" style={{ color: 'var(--emerald)' }}>
                {stats?.statusBreakdown?.['Picked Up'] || 0}
              </div>
              <div className="stat-card-sub">Successfully distributed</div>
            </div>
          </div>

          <div className="sa-charts-grid">
            <div className="card sa-chart-card">
              <div className="sa-card-head"><h2 className="sa-section-title">Booking status</h2></div>
              {statusChartData.some(d => d.value > 0) ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13 }} cursor={{ fill: 'var(--surface-3)' }} />
                    <Bar dataKey="value" radius={[4,4,0,0]}>
                      {statusChartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="empty-state" style={{ padding: '32px 0' }}><p>No bookings this month.</p></div>}
            </div>

            <div className="card sa-chart-card">
              <div className="sa-card-head"><h2 className="sa-section-title">User breakdown</h2></div>
              {userPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={userPieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false} fontSize={12}>
                      {userPieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <div className="empty-state" style={{ padding: '32px 0' }}><p>No users yet.</p></div>}
            </div>
          </div>

          {/* Inventory summary */}
          <div className="card sa-inv-summary">
            <div className="sa-card-head" style={{ padding: '20px 20px 0' }}>
              <h2 className="sa-section-title">Inventory status — {formatMonth(month, year)}</h2>
            </div>
            {inventory.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 0' }}><p>No inventory for this month.</p></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Item</th><th>Total</th><th>Allocated</th><th>Available</th><th>Price</th><th>Allocation %</th></tr>
                  </thead>
                  <tbody>
                    {inventory.map(item => {
                      const pct = item.totalQuantity > 0 ? Math.round((item.allocatedQuantity / item.totalQuantity) * 100) : 0;
                      return (
                        <tr key={item._id}>
                          <td style={{ fontWeight: 500 }}>{item.itemName}</td>
                          <td>{item.totalQuantity} {item.unit}</td>
                          <td style={{ color: 'var(--amber)' }}>{item.allocatedQuantity} {item.unit}</td>
                          <td style={{ color: 'var(--emerald)' }}>{item.availableQuantity} {item.unit}</td>
                          <td style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                            {item.pricePerUnit > 0 ? formatRupees(item.pricePerUnit) : 'Free'}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-bar" style={{ flex: 1 }}>
                                <div className="progress-fill" style={{ width: `${pct}%`, background: pct > 90 ? 'var(--rose)' : pct > 70 ? 'var(--amber)' : 'var(--emerald)' }} />
                              </div>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)', minWidth: 32 }}>{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── USERS ── */}
      {activeTab === 'users' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="sa-card-head" style={{ padding: '20px 20px 0' }}>
            <h2 className="sa-section-title">All Users ({users.length})</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="sa-role-pill sa-role-beneficiary">{beneficiaries} Beneficiaries</span>
              <span className="sa-role-pill sa-role-officer">{officers} Officers</span>
              <span className="sa-role-pill sa-role-admin">{admins} Admins</span>
            </div>
          </div>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Ration Card</th><th>Role</th><th>Family</th><th>Joined</th><th>Status</th></tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user._id} style={{ opacity: user.isActive ? 1 : 0.5 }}>
                    <td style={{ fontWeight: 500 }}>{user.name}</td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user.email}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{user.rationCardNumber}</td>
                    <td><span className={`sa-role-pill sa-role-${user.role}`}>{user.role}</span></td>
                    <td style={{ textAlign: 'center' }}>{user.familySize || 1}</td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{formatDate(user.createdAt)}</td>
                    <td>
                      <span style={{ fontSize: 13, color: user.isActive ? 'var(--emerald)' : 'var(--rose)', fontWeight: 500 }}>
                        {user.isActive ? '● Active' : '● Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── BOOKINGS ── */}
      {activeTab === 'bookings' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="sa-card-head" style={{ padding: '20px 20px 0' }}>
            <h2 className="sa-section-title">All Bookings — {formatMonth(month, year)}</h2>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{bookings.length} total</span>
          </div>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr><th>Beneficiary</th><th>Ration Card</th><th>Slot</th><th>Items</th><th>Amount</th><th>Deadline</th><th>Status</th></tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No bookings this month.</td></tr>
                ) : bookings.map(slot => {
                  const items = slot.inventoryItems?.length > 0 ? slot.inventoryItems : slot.inventoryId ? [slot.inventoryId] : [];
                  return (
                    <tr key={slot._id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{slot.userId?.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{slot.userId?.email}</div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{slot.userId?.rationCardNumber}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>Slot {slot.slotNumber}</td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {items.map((inv, i) => <span key={i} style={{ fontSize: 11, background: 'var(--surface-2)', padding: '2px 6px', borderRadius: 8, border: '1px solid var(--border)' }}>{inv?.itemName}</span>)}
                        </div>
                      </td>
                      <td style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                        {slot.totalAmount > 0 ? formatRupees(slot.totalAmount) : 'Free'}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDate(slot.pickupDeadline)}</td>
                      <td>
                        <span className={`badge badge-${slot.status.toLowerCase().replace(' ','')} badge-${slot.status === 'Picked Up' ? 'pickedup' : slot.status === 'Pending' ? 'pending' : slot.status === 'Ready' ? 'ready' : 'cancelled'}`}>
                          {slot.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── INVENTORY ── */}
      {activeTab === 'inventory' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="sa-card-head" style={{ padding: '20px 20px 0' }}>
            <h2 className="sa-section-title">Inventory — {formatMonth(month, year)}</h2>
          </div>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr><th>Item</th><th>Total</th><th>Allocated</th><th>Available</th><th>Price/Unit</th><th>Est. Revenue</th><th>Progress</th></tr>
              </thead>
              <tbody>
                {inventory.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No inventory this month.</td></tr>
                ) : inventory.map(item => {
                  const pct     = item.totalQuantity > 0 ? Math.round((item.allocatedQuantity / item.totalQuantity) * 100) : 0;
                  const revenue = (item.pricePerUnit || 0) * item.allocatedQuantity;
                  return (
                    <tr key={item._id}>
                      <td style={{ fontWeight: 500 }}>{item.itemName}</td>
                      <td>{item.totalQuantity} {item.unit}</td>
                      <td style={{ color: 'var(--amber)' }}>{item.allocatedQuantity}</td>
                      <td style={{ color: 'var(--emerald)' }}>{item.availableQuantity}</td>
                      <td style={{ fontWeight: 600 }}>{item.pricePerUnit > 0 ? formatRupees(item.pricePerUnit) : 'Free'}</td>
                      <td style={{ color: 'var(--emerald)', fontWeight: 600 }}>{revenue > 0 ? formatRupees(revenue) : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="progress-bar" style={{ flex: 1, minWidth: 80 }}>
                            <div className="progress-fill" style={{ width: `${pct}%`, background: pct > 90 ? 'var(--rose)' : pct > 70 ? 'var(--amber)' : 'var(--emerald)' }} />
                          </div>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
