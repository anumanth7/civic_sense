import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; phone?: string; location?: string }) => Promise<void>;
  demoLogin: (role: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('civicvoice_token'));
  const [loading, setLoading] = useState(true);

  // Initialize or fetch current user if token exists
  useEffect(() => {
    async function initUser() {
      if (token) {
        try {
          const res = await api.getMe();
          setUser(res.user);
        } catch {
          // If token invalid, auto-login to default citizen demo
          await performDemoLogin('citizen');
        } finally {
          setLoading(false);
        }
      } else {
        // Default seamless start: citizen demo user for instant testability
        await performDemoLogin('citizen');
        setLoading(false);
      }
    }
    initUser();
  }, []);

  const performDemoLogin = async (role: UserRole) => {
    try {
      const res = await api.demoLogin(role);
      localStorage.setItem('civicvoice_token', res.token);
      setToken(res.token);
      setUser(res.user);
    } catch (err) {
      console.error('Demo login error:', err);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    localStorage.setItem('civicvoice_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const register = async (data: { name: string; email: string; password: string; phone?: string; location?: string }) => {
    const res = await api.register(data);
    localStorage.setItem('civicvoice_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const demoLogin = async (role: UserRole) => {
    setLoading(true);
    await performDemoLogin(role);
    setLoading(false);
  };

  const logout = () => {
    localStorage.removeItem('civicvoice_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
