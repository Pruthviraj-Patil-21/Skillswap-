import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    const token = localStorage.getItem('skillswap_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
    } catch (err) {
      console.warn('[AuthContext] Session expired or invalid:', err.message);
      localStorage.removeItem('skillswap_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (!res || !res.data) {
      throw new Error('Authentication failed: Invalid response from server.');
    }
    const { token, user: userData } = res.data;
    if (!token || !userData) {
      throw new Error('Authentication response is missing token or user profile.');
    }
    localStorage.setItem('skillswap_token', token);
    setUser(userData);
    return userData;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    if (!res || !res.data) {
      throw new Error('Registration failed: Invalid response from server.');
    }
    const { token, user: userData } = res.data;
    if (token) {
      localStorage.setItem('skillswap_token', token);
    }
    if (userData) {
      setUser(userData);
    }
    return userData || res.data;
  };

  const logout = () => {
    localStorage.removeItem('skillswap_token');
    setUser(null);
  };

  const refreshUser = async () => {
    await fetchCurrentUser();
  };

  const isAdmin = user && ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'].includes(user.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      isStudent: false,
      login: async () => {},
      logout: () => {},
      refreshProfile: async () => {},
      loading: false,
    };
  }
  return context;
}
