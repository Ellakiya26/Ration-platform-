import { useState, useEffect } from 'react';
import { userAPI } from '../../services/api';
import { formatDate, getInitials, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './AdminUsers.css';

function AddUserModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    name: '', rationCardNumber: '', phone: '',
    address: '', familySize: 1, role: 'beneficiary', email: ''
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: name === 'familySize' ? Number(value) : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.rationCardNumber || !form.phone) {
      toast.error('Name, Ration Card Number and Phone are required.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await userAPI.createUser(form);
      toast.success(`${form.name} added successfully!`);
      onSaved(data.data.user);
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Add New User</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              User will login with Ration Card Number + Phone Number
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" name="name" value={form.name}
                  onChange={handleChange} placeholder="e.g. Arjun Kumar" required />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="form-input" name="role" value={form.role} onChange={handleChange}>
                  <option value="beneficiary">Beneficiary</option>
                  <option value="officer">Officer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Ration Card Number *
                <span style={{ fontSize: 11, color: 'var(--gold-600)', background: 'var(--gold-50)', border: '1px solid var(--gold-100)', padding: '2px 8px', borderRadius: 10, marginLeft: 8 }}>
                  Login ID
                </span>
              </label>
              <input className="form-input" name="rationCardNumber" value={form.rationCardNumber}
                onChange={handleChange} placeholder="e.g. TN9360168577" required />
            </div>

            <div className="form-group">
              <label className="form-label">
                Phone Number *
                <span style={{ fontSize: 11, color: 'var(--sky)', background: 'var(--sky-light)', border: '1px solid rgba(2,132,199,0.2)', padding: '2px 8px', borderRadius: 10, marginLeft: 8 }}>
                  Password
                </span>
              </label>
              <input className="form-input" name="phone" value={form.phone}
                onChange={handleChange} placeholder="e.g. 9876543210" required />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                This phone number will be used as the login password
              </span>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Family Size</label>
                <input className="form-input" type="number" name="familySize"
                  value={form.familySize} onChange={handleChange} min={1} max={20} />
              </div>
              <div className="form-group">
                <label className="form-label">Email (optional)</label>
                <input className="form-input" type="email" name="email" value={form.email}
                  onChange={handleChange} placeholder="user@example.com" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Address (optional)</label>
              <input className="form-input" name="address" value={form.address}
                onChange={handleChange} placeholder="Door No., Street, City" />
            </div>

            <div className="add-user-login-preview">
              <div className="aul-title">🔑 Login credentials for this user</div>
              <div className="aul-row">
                <span>Ration Card (User ID)</span>
                <strong>{form.rationCardNumber || '—'}</strong>
              </div>
              <div className="aul-row">
                <span>Phone (Password)</span>
                <strong>{form.phone || '—'}</strong>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Adding…</> : 'Add User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [roleFilter, setRole]   = useState('all');
  const [toggling, setToggling] = useState(null);
  const [showAdd,  setShowAdd]  = useState(false);

  useEffect(() => {
    userAPI.getAll()
      .then(({ data }) => setUsers(data.data.users))
      .catch(() => toast.error('Failed to load users.'))
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async (id) => {
    setToggling(id);
    try {
      const { data } = await userAPI.toggleStatus(id);
      setUsers(prev => prev.map(u => u._id === id ? data.data.user : u));
      toast.success(`User ${data.data.user.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setToggling(null);
    }
  };

  const handleUserAdded = (newUser) => {
    setUsers(prev => [newUser, ...prev]);
  };

  const filtered = users.filter(u => {
    const matchRole   = roleFilter === 'all' || u.role === roleFilter;
    const matchSearch = !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.rationCardNumber?.toLowerCase().includes(search.toLowerCase()) ||
      u.phone?.includes(search);
    return matchRole && matchSearch;
  });

  const counts = users.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="page fade-in">
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1>User Management</h1>
          <p>Add and manage all users — beneficiaries, officers and admins</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          + Add New User
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-card-label">Total Users</div>
          <div className="stat-card-value">{users.length}</div>
          <div className="stat-card-sub">All roles</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Beneficiaries</div>
          <div className="stat-card-value" style={{ color: 'var(--gold-600)' }}>{counts.beneficiary || 0}</div>
          <div className="stat-card-sub">Households registered</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Officers</div>
          <div className="stat-card-value" style={{ color: 'var(--sky)' }}>{counts.officer || 0}</div>
          <div className="stat-card-sub">Distribution officers</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Admins</div>
          <div className="stat-card-value" style={{ color: 'var(--rose)' }}>{counts.admin || 0}</div>
          <div className="stat-card-sub">System administrators</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card au-filters" style={{ marginBottom: 16 }}>
        <input
          className="form-input"
          style={{ maxWidth: 340 }}
          placeholder="Search by name, ration card or phone…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="au-role-tabs">
          {[['all','All'], ['beneficiary','Beneficiaries'], ['officer','Officers'], ['admin','Admins']].map(([k, l]) => (
            <button
              key={k}
              className={`ab-status-tab ${roleFilter === k ? 'active' : ''}`}
              onClick={() => setRole(k)}
            >
              {l}
              {k !== 'all' && <span className="ab-tab-count">{counts[k] || 0}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="ab-table-header">
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {loading ? 'Loading…' : `${filtered.length} user${filtered.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 56 }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <h3>No users found</h3>
            <p>Try a different search or click "Add New User".</p>
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add New User</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Ration Card (Login ID)</th>
                  <th>Phone (Password)</th>
                  <th>Family</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(user => (
                  <tr key={user._id} className={!user.isActive ? 'au-row-inactive' : ''}>
                    <td>
                      <div className="ab-user-cell">
                        <div className="au-avatar" style={{
                          background: user.role === 'admin' ? 'var(--rose-light)' : user.role === 'officer' ? 'var(--navy-100)' : 'var(--gold-50)',
                          color:      user.role === 'admin' ? 'var(--rose)'       : user.role === 'officer' ? 'var(--navy-700)' : 'var(--gold-700)',
                        }}>
                          {getInitials(user.name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500 }}>{user.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mono-sm">{user.rationCardNumber || '—'}</span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                        {user.phone || '—'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>{user.familySize || 1}</td>
                    <td>
                      <span className={`au-role-badge au-role-${user.role}`}>{user.role}</span>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDate(user.createdAt)}
                    </td>
                    <td>
                      <span className={`au-status-dot ${user.isActive ? 'active' : 'inactive'}`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${user.isActive ? 'btn-danger' : 'btn-outline'}`}
                        onClick={() => handleToggle(user._id)}
                        disabled={toggling === user._id}
                      >
                        {toggling === user._id
                          ? <span className="spinner" />
                          : user.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdd && (
        <AddUserModal
          onClose={() => setShowAdd(false)}
          onSaved={handleUserAdded}
        />
      )}
    </div>
  );
}
