import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('jobflow_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('jobflow_access');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me/');
      setUser(data);
      localStorage.setItem('jobflow_user', JSON.stringify(data));
      return data;
    } catch {
      localStorage.removeItem('jobflow_access');
      localStorage.removeItem('jobflow_refresh');
      localStorage.removeItem('jobflow_user');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login/', credentials);
    localStorage.setItem('jobflow_access', data.access);
    localStorage.setItem('jobflow_refresh', data.refresh);
    localStorage.setItem('jobflow_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register/', payload);
    localStorage.setItem('jobflow_access', data.access);
    localStorage.setItem('jobflow_refresh', data.refresh);
    localStorage.setItem('jobflow_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('jobflow_access');
    localStorage.removeItem('jobflow_refresh');
    localStorage.removeItem('jobflow_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
