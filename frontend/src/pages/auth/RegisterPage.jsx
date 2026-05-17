import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './Auth.css';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', rationCardNumber: '',
    phone: '', address: '', familySize: 1, role: 'beneficiary',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === 'familySize' ? Number(value) : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const user = await register(form);
      toast.success('Account created successfully!');
      if (user.role === 'beneficiary') navigate('/dashboard', { replace: true });
      else if (user.role === 'officer') navigate('/admin', { replace: true });
      else navigate('/super-admin', { replace: true });
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-brand-icon">⚖</div>
          <div>
            <div className="auth-brand-name">RationNet</div>
            <div className="auth-brand-tagline">Smart Ration Distribution Platform</div>
          </div>
        </div>
        <div className="auth-hero">
          <h1>Register your account today</h1>
          <p>Create your account to access the ration distribution system based on your role.</p>
          <div className="auth-features">
            <div className="auth-feature"><span>✓</span> Beneficiary — book monthly ration slots</div>
            <div className="auth-feature"><span>✓</span> Officer — manage bookings and inventory</div>
            <div className="auth-feature"><span>✓</span> Admin — full system control and reports</div>
          </div>
        </div>
        <div className="auth-pattern" aria-hidden />
      </div>

      <div className="auth-right">
        <div className="auth-card auth-card-wide fade-in">
          <div className="auth-card-header">
            <h2>Create account</h2>
            <p>Fill in your details to register</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Full name</label>
                <input className="form-input" type="text" name="name" value={form.name} onChange={handleChange} placeholder="Arjun Kumar" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input className="form-input" type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Ration card / ID number</label>
                <input className="form-input" type="text" name="rationCardNumber" value={form.rationCardNumber} onChange={handleChange} placeholder="TN/CHN/2024/001" required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone number</label>
                <input className="form-input" type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" type="text" name="address" value={form.address} onChange={handleChange} placeholder="Door No., Street, City" />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Family size</label>
                <input className="form-input" type="number" name="familySize" value={form.familySize} onChange={handleChange} min={1} max={20} />
              </div>
              <div className="form-group">
                <label className="form-label">Account type</label>
                <select className="form-input" name="role" value={form.role} onChange={handleChange}>
                  <option value="beneficiary">Beneficiary</option>
                  <option value="officer">Officer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            {/* Role description */}
            <div className="role-info-box">
              {form.role === 'beneficiary' && <span>📦 Can browse shop, add to cart, and book monthly ration slots.</span>}
              {form.role === 'officer'     && <span>📋 Can manage bookings, update slot statuses, and configure inventory.</span>}
              {form.role === 'admin'       && <span>⚙ Full system access — manage all users, officers, reports, and settings.</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" name="password" value={form.password} onChange={handleChange} placeholder="Minimum 6 characters" required />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
              {loading ? <><span className="spinner" />Creating account…</> : 'Create account'}
            </button>
          </form>

          <div className="auth-card-footer">
            <p>Already have an account? <Link to="/login">Sign in</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
