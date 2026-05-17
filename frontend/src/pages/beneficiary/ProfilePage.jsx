import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../services/api';
import { formatDate, getInitials, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './ProfilePage.css';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form,    setForm]    = useState({
    name:       user?.name       || '',
    phone:      user?.phone      || '',
    address:    user?.address    || '',
    familySize: user?.familySize || 1,
  });
  const [loading, setLoading] = useState(false);
  const [saved,   setSaved]   = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: name === 'familySize' ? Number(value) : value }));
    setSaved(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await userAPI.updateMe(form);
      updateUser(data.data.user);
      setSaved(true);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>My Profile</h1>
        <p>View and update your account details</p>
      </div>

      <div className="profile-grid">
        {/* Avatar card */}
        <div className="card profile-id-card">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">{getInitials(user?.name)}</div>
          </div>
          <div className="profile-name">{user?.name}</div>
          <div className="profile-email">{user?.email}</div>
          <span className={`au-role-badge au-role-${user?.role}`} style={{ marginTop: 4 }}>
            {user?.role}
          </span>

          <div className="profile-divider" />

          <div className="profile-detail-list">
            <div className="profile-detail">
              <span className="profile-detail-label">Ration card</span>
              <span className="profile-detail-value mono-sm">{user?.rationCardNumber || '—'}</span>
            </div>
            <div className="profile-detail">
              <span className="profile-detail-label">Family size</span>
              <span className="profile-detail-value">{user?.familySize || 1} members</span>
            </div>
            <div className="profile-detail">
              <span className="profile-detail-label">Member since</span>
              <span className="profile-detail-value">{formatDate(user?.createdAt)}</span>
            </div>
            <div className="profile-detail">
              <span className="profile-detail-label">Account status</span>
              <span className="au-status-dot active">Active</span>
            </div>
          </div>
        </div>

        {/* Edit form */}
        <div className="card profile-form-card">
          <div className="profile-form-header">
            <h2>Edit profile</h2>
            <p>Update your personal information</p>
          </div>
          <form onSubmit={handleSubmit} className="profile-form">
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input className="form-input" name="name" value={form.name}
                onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone number</label>
              <input className="form-input" name="phone" value={form.phone}
                onChange={handleChange} placeholder="+91 98765 43210" />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" name="address" value={form.address}
                onChange={handleChange} placeholder="Door No., Street, City" />
            </div>
            {user?.role === 'beneficiary' && (
              <div className="form-group">
                <label className="form-label">Family size</label>
                <input className="form-input" type="number" name="familySize"
                  value={form.familySize} onChange={handleChange} min={1} max={20} />
              </div>
            )}

            <div className="profile-form-footer">
              {saved && (
                <span className="profile-saved-msg">✓ Changes saved</span>
              )}
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><span className="spinner" />Saving…</> : 'Save changes'}
              </button>
            </div>
          </form>

          <div className="profile-readonly-section">
            <div className="profile-readonly-label">Read-only fields</div>
            <div className="profile-readonly-grid">
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input className="form-input" value={user?.email || ''} readOnly
                  style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Ration card number</label>
                <input className="form-input" value={user?.rationCardNumber || ''} readOnly
                  style={{ background: 'var(--surface-2)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }} />
              </div>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-hint)', marginTop: 8 }}>
              Email and ration card number cannot be changed. Contact your distribution officer if these need to be updated.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
