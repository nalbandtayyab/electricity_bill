import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient, { setAccessToken } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth: attempt silent refresh on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const res = await apiClient.post('/auth/refresh');
        setUser(res.data.user);
        setAccessToken(res.data.accessToken);
      } catch (err) {
        // Silent fail is fine on startup - means user needs to log in
        console.log('No active session found.');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Listen to token refresh failures
    const handleForceLogout = () => {
      setUser(null);
      setAccessToken('');
    };

    window.addEventListener('auth-logout', handleForceLogout);
    return () => window.removeEventListener('auth-logout', handleForceLogout);
  }, []);

  const register = async (name, email, password, houseNumber) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/register', { name, email, password, houseNumber });
      setUser(res.data.user);
      setAccessToken(res.data.accessToken);
      return res.data.user;
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      setUser(res.data.user);
      setAccessToken(res.data.accessToken);
      return res.data.user;
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      console.error('Logout error on server:', err.message);
    } finally {
      setUser(null);
      setAccessToken('');
      setLoading(false);
    }
  };

  const value = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    register,
    login,
    logout,
    setError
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
