import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [artist, setArtist] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setArtist(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch('/auth/me');
      setUser(data.user);
      setArtist(data.artist || null);
    } catch {
      setToken(null);
      setUser(null);
      setArtist(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (identifier, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    setToken(data.token);
    setUser(data.user);
    setArtist(data.artist || null);
    return data;
  };

  const register = async (payload) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: payload,
    });
    setToken(data.token);
    setUser(data.user);
    setArtist(data.artist || null);
    return data;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setArtist(null);
  };

  const updateProfile = async (payload) => {
    const data = await apiFetch('/auth/me', {
      method: 'PUT',
      body: payload,
    });
    setUser(data.user);
    if (data.artist) setArtist(data.artist);
    return data;
  };

  return (
    <AuthContext.Provider value={{ user, artist, loading, login, register, logout, refreshMe, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
