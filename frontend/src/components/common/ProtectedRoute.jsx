import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    // Redirect each role to their correct home
    if (user.role === 'beneficiary') return <Navigate to="/dashboard"   replace />;
    if (user.role === 'officer')     return <Navigate to="/admin"       replace />;
    if (user.role === 'admin')       return <Navigate to="/super-admin" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
}
