import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  id: string;
  employeeId: string;
  fullName?: string;
  designation?: string;
  role: string;
  email?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (user: User) => void;
  logout: (endServerSession?: boolean) => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

// Configure API base URL if specified in environment (production deployment)
if (import.meta.env.VITE_API_URL) {
  axios.defaults.baseURL = import.meta.env.VITE_API_URL.replace(/\/$/, '');
}
axios.defaults.withCredentials = true;

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    axios.get('/api/auth/me')
      .then((response) => {
        if (cancelled) return;
        const role = response.data.role;
        const profile = response.data.user;
        setUser({ ...profile, employeeId: profile.employeeId || profile.username, role });
        setToken('cookie-session');
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setToken(null);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const login = (newUser: User) => {
    setToken('cookie-session');
    setUser(newUser);
  };

  const logout = (endServerSession = true) => {
    if (endServerSession) void axios.post('/api/auth/logout').catch((error) => console.warn('Server-side logout could not be confirmed:', error));
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
