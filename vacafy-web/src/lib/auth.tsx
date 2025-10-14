import React from 'react';
import { clearToken as clearT, getToken as getT, setToken as setT } from './api';

type AuthContextType = {
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
};

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = React.useState<string | null>(() => getT());
  const login = React.useCallback((t: string) => { setT(t); setToken(t); }, []);
  const logout = React.useCallback(() => { clearT(); setToken(null); }, []);
  const value = React.useMemo(() => ({ token, login, logout }), [token, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
