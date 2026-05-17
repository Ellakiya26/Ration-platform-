import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { getInitials } from '../../utils/helpers';
import './Sidebar.css';

const NAV_BENEFICIARY = [
  { to: '/dashboard', icon: '⊞', label: 'Dashboard'    },
  { to: '/shop',      icon: '🛒', label: 'Ration Shop'  },
  { to: '/cart',      icon: '🛍', label: 'My Cart'      },
  { to: '/my-orders', icon: '📋', label: 'My Orders'    },
  { to: '/profile',   icon: '◯', label: 'Profile'      },
];

const NAV_OFFICER = [
  { to: '/admin',            icon: '⊞', label: 'Overview'       },
  { to: '/admin/bookings',   icon: '📋', label: 'All Bookings'   },
  { to: '/admin/inventory',  icon: '📦', label: 'Inventory'      },
  { to: '/admin/users',      icon: '👥', label: 'Beneficiaries'  },
  { to: '/admin/complaints', icon: '⚠',  label: 'Loss Complaints'},
  { to: '/profile',          icon: '◯', label: 'Profile'        },
];

const NAV_ADMIN = [
  { to: '/super-admin',            icon: '⚙',  label: 'System Dashboard' },
  { to: '/super-admin/bookings',   icon: '📋', label: 'All Bookings'     },
  { to: '/super-admin/inventory',  icon: '📦', label: 'Inventory'        },
  { to: '/super-admin/users',      icon: '👥', label: 'All Users'        },
  { to: '/super-admin/complaints', icon: '⚠',  label: 'Loss Complaints'  },
  { to: '/profile',                icon: '◯', label: 'Profile'          },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { cartItems }    = useCart();
  const navigate         = useNavigate();

  const navItems =
    user?.role === 'admin'   ? NAV_ADMIN :
    user?.role === 'officer' ? NAV_OFFICER :
    NAV_BENEFICIARY;

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleColor =
    user?.role === 'admin'   ? '#e57373' :
    user?.role === 'officer' ? '#60a5fa' :
    'var(--gold-300)';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon">⚖</span>
        </div>
        <div>
          <div className="sidebar-logo-name">RationNet</div>
          <div className="sidebar-logo-sub">Distribution Platform</div>
        </div>
      </div>

      <div className="sidebar-role-strip" style={{ borderColor: roleColor }}>
        <span style={{ color: roleColor }}>
          {user?.role === 'admin'   ? '⚙ Super Admin'       :
           user?.role === 'officer' ? '📋 Officer Portal'   :
                                      '📦 Beneficiary Portal'}
        </span>
      </div>

      <div className="sidebar-section-label">Navigation</div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isCart = item.to === '/cart';
          const isHome = ['/dashboard', '/admin', '/super-admin'].includes(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={isHome}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {isCart && cartItems.length > 0 && (
                <span className="sidebar-badge">{cartItems.length}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-user">
        <div className="sidebar-avatar" style={{ borderColor: `${roleColor}55` }}>
          {getInitials(user?.name)}
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{user?.name}</div>
          <div className="sidebar-user-role" style={{ color: roleColor, textTransform: 'capitalize' }}>
            {user?.role}
          </div>
        </div>
        <button className="sidebar-logout" onClick={handleLogout} title="Logout">⏻</button>
      </div>
    </aside>
  );
}
