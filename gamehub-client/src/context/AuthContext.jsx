import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { setOnUnauthorized } from '../api/axiosClient';

// ── Storage key ─────────────────────────────────────────────────────── //
// axiosClient.js reads the same key to attach the Authorization header,
// so the two files must agree on this constant.
import { STORAGE_KEYS } from '../lib/constants';

// ── Context ──────────────────────────────────────────────────────────── //
const AuthContext = createContext(null);

// ── Provider ─────────────────────────────────────────────────────────── //
export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.token === 'string' && parsed.token.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    setOnUnauthorized(() => {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      setUser(null);
      navigate('/login', { replace: true });
    });
  }, [navigate]);

  // ── login ─────────────────────────────────────────────────────────── //
  const login = (authPayload) => {
    if (!authPayload || !authPayload.token) return;
    const { token, userId, username, email, profilePictureUrl } = authPayload;
    const stored = {
      token,
      userId: userId ?? null,
      username: username ?? '',
      email: email ?? '',
      profilePictureUrl: profilePictureUrl ?? null,
    };
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, JSON.stringify(stored));
    setUser(stored);
  };

  // ── logout ────────────────────────────────────────────────────────── //
  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    setUser(null);
  };

  const value = {
    user,                       // { token, userId, username, email } | null
    isAuthenticated: user !== null,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── Hook ─────────────────────────────────────────────────────────────── //
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
