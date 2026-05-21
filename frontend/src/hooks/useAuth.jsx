import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if session is already stored on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('dana_sentra_jwt');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        if (response.status === 'success' && response.user) {
          // Re-assemble user profile with member links if applicable
          const u = response.user;
          const uData = {
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            memberId: u.member?.id || null,
            memberNumber: u.member?.member_number || null,
            memberStatus: u.member?.status || null
          };
          setUser(uData);
          localStorage.setItem('dana_sentra_user', JSON.stringify(uData));
        }
      } catch (err) {
        console.error('Session validation failed:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Listen to session expired events from api.js
    const handleAuthExpired = () => {
      setUser(null);
      window.location.href = '/login?expired=true';
    };

    window.addEventListener('auth-expired', handleAuthExpired);
    return () => {
      window.removeEventListener('auth-expired', handleAuthExpired);
    };
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.status === 'success') {
        localStorage.setItem('dana_sentra_jwt', res.token);
        localStorage.setItem('dana_sentra_user', JSON.stringify(res.user));
        setUser(res.user);
        return res.user;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, confirmPassword, role = 'anggota') => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/register', { name, email, password, confirmPassword, role });
      if (res.status === 'success') {
        localStorage.setItem('dana_sentra_jwt', res.token);
        localStorage.setItem('dana_sentra_user', JSON.stringify(res.user));
        setUser(res.user);
        return res.user;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('dana_sentra_jwt');
    localStorage.removeItem('dana_sentra_user');
    setUser(null);
  };

  const checkAccess = (...allowedRoles) => {
    return user && allowedRoles.includes(user.role);
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    checkAccess,
    isAuthenticated: !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
