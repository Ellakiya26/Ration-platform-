import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './Auth.css';

export default function LoginPage() {
  const { login }   = useAuth();
  const navigate    = useNavigate();
  const [form, setForm] = useState({ rationCardNumber: '', phone: '', name: '' });
  const [loading,   setLoading]   = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [isNew,     setIsNew]     = useState(false); // shows name field for new users

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rationCardNumber.trim()) {
      toast.error('Please enter your Ration Card Number.');
      return;
    }
    if (!form.phone.trim()) {
      toast.error('Please enter your Phone Number.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(form.rationCardNumber, form.phone, form.name);

      if (user._isNew) {
        toast.success(`Welcome to RationNet, ${user.name.split(' ')[0]}! Account created.`);
      } else {
        toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      }

      if (user.role === 'beneficiary') navigate('/dashboard',   { replace: true });
      else if (user.role === 'officer') navigate('/admin',      { replace: true });
      else                              navigate('/super-admin', { replace: true });
    } catch (err) {
      const msg = apiError(err);
      // If new user, show name field
      if (msg.includes('Incorrect Phone')) {
        toast.error(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left panel */}
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-brand-icon">⚖</div>
          <div>
            <div className="auth-brand-name">RationNet</div>
            <div className="auth-brand-tagline">Smart Ration Distribution Platform</div>
          </div>
        </div>

        <div className="auth-hero">
          <h1>Equitable food distribution for every citizen</h1>
          <p>
            A transparent, digital system that prevents hoarding and ensures
            every family receives their fair allocation — on time, every month.
          </p>
          <div className="auth-features">
            <div className="auth-feature"><span>✓</span> One verified booking per household per month</div>
            <div className="auth-feature"><span>✓</span> Real-time slot status tracking</div>
            <div className="auth-feature"><span>✓</span> Tamper-proof audit trail</div>
          </div>
        </div>

        <div className="auth-info-box">
          <div className="auth-info-title">How to sign in</div>
          <div className="auth-info-row">
            <span className="auth-info-icon">🪪</span>
            <div>
              <strong>Ration Card Number</strong>
              <p>Your unique ration card ID (e.g. TN9360168577)</p>
            </div>
          </div>
          <div className="auth-info-row">
            <span className="auth-info-icon">📱</span>
            <div>
              <strong>Phone Number</strong>
              <p>Your registered mobile number</p>
            </div>
          </div>
          <div className="auth-info-new">
            <span>🆕</span>
            <p>New user? Just enter your Ration Card Number and Phone Number — your account will be created automatically!</p>
          </div>
        </div>

        <div className="auth-pattern" aria-hidden />
      </div>

      {/* Right panel */}
      <div className="auth-right">
        <div className="auth-card fade-in">
          <div className="auth-card-header">
            <h2>Sign in</h2>
            <p>New users are registered automatically</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">

            {/* Ration Card Number */}
            <div className="form-group">
              <label className="form-label">
                Ration Card Number
                <span className="form-label-hint">User ID</span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">🪪</span>
                <input
                  className="form-input auth-input-with-icon"
                  type="text"
                  name="rationCardNumber"
                  value={form.rationCardNumber}
                  onChange={handleChange}
                  placeholder="e.g. TN9360168577"
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Phone Number */}
            <div className="form-group">
              <label className="form-label">
                Phone Number
                <span className="form-label-hint">Password</span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">📱</span>
                <input
                  className="form-input auth-input-with-icon"
                  type={showPhone ? 'text' : 'password'}
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPhone(p => !p)}
                  tabIndex={-1}
                >
                  {showPhone ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {/* Name — shown for new users */}
            <div className="form-group">
              <label className="form-label">
                Your Name
                <span className="form-label-hint" style={{ background: 'var(--emerald-light)', color: 'var(--emerald)', borderColor: 'rgba(15,138,95,0.2)' }}>
                  Optional for new users
                </span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">👤</span>
                <input
                  className="form-input auth-input-with-icon"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name (for new accounts)"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading
                ? <><span className="spinner" /> Please wait…</>
                : 'Sign in →'}
            </button>

            <div className="auth-auto-register-note">
              <span>🆕</span>
              <span>
                First time? Just enter your Ration Card Number and Phone Number.
                Your account will be created automatically.
              </span>
            </div>
          </form>

          <div className="auth-help-box">
            <div className="auth-help-title">🔑 Already registered?</div>
            <p>
              Use the same Ration Card Number and Phone Number you used before.
              Contact your officer if you forgot your details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
