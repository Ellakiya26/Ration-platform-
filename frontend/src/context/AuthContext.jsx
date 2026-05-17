import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(() => JSON.parse(localStorage.getItem('rn_user') || 'null'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('rn_token');
    if (token) {
      authAPI.getMe()
        .then(({ data }) => {
          setUser(data.data.user);
          localStorage.setItem('rn_user', JSON.stringify(data.data.user));
        })
        .catch(() => {
          localStorage.removeItem('rn_token');
          localStorage.removeItem('rn_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Login — if new user, auto-creates account
  const login = useCallback(async (rationCardNumber, phone, name) => {
    const { data } = await authAPI.login({ rationCardNumber, phone, name });
    localStorage.setItem('rn_token', data.token);
    localStorage.setItem('rn_user',  JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('rn_token');
    localStorage.removeItem('rn_user');
    setUser(null);
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('rn_user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
