import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import AppLayout from './components/common/AppLayout';

import LoginPage from './pages/auth/LoginPage';

import BeneficiaryDashboard from './pages/beneficiary/BeneficiaryDashboard';
import MyOrdersPage         from './pages/beneficiary/MyOrdersPage';
import ProfilePage          from './pages/beneficiary/ProfilePage';
import CataloguePage        from './pages/beneficiary/CataloguePage';
import CartPage             from './pages/beneficiary/CartPage';

import AdminDashboard     from './pages/admin/AdminDashboard';
import AdminBookingsPage  from './pages/admin/AdminBookingsPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminUsersPage     from './pages/admin/AdminUsersPage';

import SuperAdminDashboard  from './pages/superadmin/SuperAdminDashboard';
import AdminComplaintPage   from './pages/superadmin/AdminComplaintPage';

import OfficerComplaintPage from './pages/officer/OfficerComplaintPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh' }}>
      <div className="spinner" style={{ width:32, height:32 }} />
    </div>
  );
  if (!user)                       return <Navigate to="/login"       replace />;
  if (user.role === 'beneficiary') return <Navigate to="/dashboard"   replace />;
  if (user.role === 'officer')     return <Navigate to="/admin"       replace />;
  if (user.role === 'admin')       return <Navigate to="/super-admin" replace />;
  return <Navigate to="/login" replace />;
}

const toastStyle = {
  fontFamily: 'var(--font-body)', fontSize: '14px',
  borderRadius: '10px', boxShadow: 'var(--shadow-lg)',
  border: '1px solid var(--border)', background: 'var(--surface)',
  color: 'var(--text-primary)', padding: '12px 16px',
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster position="top-right" toastOptions={{
            duration: 3500, style: toastStyle,
            success: { iconTheme: { primary: 'var(--emerald)', secondary: '#fff' } },
            error:   { iconTheme: { primary: 'var(--rose)',    secondary: '#fff' } },
          }} />

          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/"      element={<RootRedirect />} />

            {/* ── Beneficiary ── */}
            <Route element={<ProtectedRoute roles={['beneficiary']}><AppLayout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<BeneficiaryDashboard />} />
              <Route path="/shop"      element={<CataloguePage />} />
              <Route path="/cart"      element={<CartPage />} />
              <Route path="/my-orders" element={<MyOrdersPage />} />
              <Route path="/book-slot" element={<CataloguePage />} />
              <Route path="/profile"   element={<ProfilePage />} />
            </Route>

            {/* ── Officer ── */}
            <Route element={<ProtectedRoute roles={['officer']}><AppLayout /></ProtectedRoute>}>
              <Route path="/admin"            element={<AdminDashboard />} />
              <Route path="/admin/bookings"   element={<AdminBookingsPage />} />
              <Route path="/admin/inventory"  element={<AdminInventoryPage />} />
              <Route path="/admin/users"      element={<AdminUsersPage />} />
              <Route path="/admin/complaints" element={<OfficerComplaintPage />} />
              <Route path="/profile"          element={<ProfilePage />} />
            </Route>

            {/* ── Admin ── */}
            <Route element={<ProtectedRoute roles={['admin']}><AppLayout /></ProtectedRoute>}>
              <Route path="/super-admin"              element={<SuperAdminDashboard />} />
              <Route path="/super-admin/bookings"     element={<AdminBookingsPage />} />
              <Route path="/super-admin/inventory"    element={<AdminInventoryPage />} />
              <Route path="/super-admin/users"        element={<AdminUsersPage />} />
              <Route path="/super-admin/complaints"   element={<AdminComplaintPage />} />
              <Route path="/profile"                  element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
