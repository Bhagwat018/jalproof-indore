import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { fetchMe, loginUser, signupUser } from '../services/api';
import { clearToken, getToken, saveToken } from '../services/authStorage';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (name: string, password: string) => Promise<void>;
  signup: (params: {
    name: string;
    password: string;
    indore_ward: string;
    avatarUri?: string | null;
  }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getToken();
        if (stored) {
          const { user: me } = await fetchMe(stored);
          setToken(stored);
          setUser(me);
        }
      } catch {
        await clearToken();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (name: string, password: string) => {
    const res = await loginUser({ name, password });
    await saveToken(res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const signup = async (params: {
    name: string;
    password: string;
    indore_ward: string;
    avatarUri?: string | null;
  }) => {
    const res = await signupUser(params);
    await saveToken(res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = async () => {
    await clearToken();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
