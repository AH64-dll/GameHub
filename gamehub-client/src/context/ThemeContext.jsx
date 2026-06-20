import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { updateTheme as updateThemeApi } from '../api/profileApi';
import { STORAGE_KEYS } from '../lib/constants';

const VALID_THEMES  = ['dark', 'pink', 'red', 'ocean'];
const DEFAULT_THEME = 'dark';

// ── Context ──────────────────────────────────────────────────────────── //
const ThemeContext = createContext(null);

// ── Provider ─────────────────────────────────────────────────────────── //
export function ThemeProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [theme, setThemeState] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.THEME);
    return VALID_THEMES.includes(stored) ? stored : DEFAULT_THEME;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setTheme = (newTheme) => {
    if (!VALID_THEMES.includes(newTheme)) return;
    localStorage.setItem(STORAGE_KEYS.THEME, newTheme);
    setThemeState(newTheme);
    if (isAuthenticated) {
      updateThemeApi(newTheme).catch(err => console.error('Failed to sync theme:', err));
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ── Hook ─────────────────────────────────────────────────────────────── //
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
