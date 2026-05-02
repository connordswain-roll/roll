import { createContext, useContext, useEffect, useState } from 'react';

const ThemeCtx = createContext(null);
const KEY = 'dnd-theme';
const THEMES = ['theme-dark', 'theme-light', 'theme-parchment'];

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem(KEY) || 'theme-dark');

  useEffect(() => {
    const html = document.documentElement;
    THEMES.forEach((t) => html.classList.remove(t));
    html.classList.add(theme);
    localStorage.setItem(KEY, theme);
  }, [theme]);

  const cycle = () => {
    const idx = THEMES.indexOf(theme);
    setTheme(THEMES[(idx + 1) % THEMES.length]);
  };

  return (
    <ThemeCtx.Provider value={{ theme, setTheme, cycle, themes: THEMES }}>
      {children}
    </ThemeCtx.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error('useTheme must be inside ThemeProvider');
  return ctx;
};
