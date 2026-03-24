import { useState, useEffect } from 'react';
import { THEMES } from '../data/themes';

const STORAGE_KEY = 'pixelOffice_theme';

export function useTheme() {
  const [themeId, setThemeId] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && THEMES[saved] ? saved : 'default';
    } catch {
      return 'default';
    }
  });

  useEffect(() => {
    const theme = THEMES[themeId];
    if (!theme) return;

    const root = document.documentElement;

    if (themeId === 'default') {
      // Remove all overrides — let :root defaults shine through
      const allVarKeys = Object.keys(THEMES.dark.variables);
      allVarKeys.forEach(key => root.style.removeProperty(key));
    } else {
      // First remove all, then apply new theme
      const allVarKeys = Object.keys(THEMES.dark.variables);
      allVarKeys.forEach(key => root.style.removeProperty(key));
      Object.entries(theme.variables).forEach(([key, value]) => {
        root.style.setProperty(key, value);
      });
    }

    localStorage.setItem(STORAGE_KEY, themeId);
  }, [themeId]);

  return {
    currentTheme: themeId,
    setTheme: setThemeId,
    themes: Object.values(THEMES),
  };
}
