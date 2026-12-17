import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'syntax_theme';
const LIGHT_THEME_COLOR = '#F8FAF9';
const DARK_THEME_COLOR = '#0B0F14';

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function readStoredTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'light';
  } catch {
    return 'light';
  }
}

function applyThemeToDocument(theme) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
  }
}

/**
 * Provides toggleable 'light' (default Light & Green) and 'dark' (Previous Dark) themes
 * persisted in localStorage under 'syntax_theme'.
 */
export function ThemeProvider({ children, defaultTheme }) {
  const [theme, setThemeState] = useState(() => defaultTheme || readStoredTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures in restricted browsing contexts
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    setThemeState((prev) => {
      const resolved = typeof nextTheme === 'function' ? nextTheme(prev) : nextTheme;
      return resolved === 'dark' ? 'dark' : 'light';
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Access `{ theme, isDark, setTheme, toggleTheme }`.
 */
export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Accessible Light/Dark theme toggle button with Sun/Moon icons.
 */
export function ThemeToggle({
  showLabel = false,
  size = 'sm',
  className = '',
  ariaLabel,
  ...rest
}) {
  const { isDark, toggleTheme } = useTheme();
  const label = ariaLabel || (isDark ? 'Switch to light theme' : 'Switch to dark theme');

  const sizeClasses =
    size === 'md'
      ? 'min-h-[40px] px-3 py-2 text-sm gap-2 rounded-xl'
      : 'min-h-[34px] px-2.5 py-1.5 text-xs gap-1.5 rounded-lg';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={[
        'inline-flex items-center justify-center font-medium border border-border bg-surface text-ink-muted',
        'hover:text-ink hover:bg-canvas-subtle hover:border-border-strong transition-colors duration-150',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]',
        sizeClasses,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <span className="relative inline-flex items-center justify-center w-4 h-4" aria-hidden="true">
        {isDark ? (
          <Sun className="w-4 h-4 text-[#E8A33D] transition-transform duration-200 motion-reduce:transition-none" />
        ) : (
          <Moon className="w-4 h-4 text-emerald-700 transition-transform duration-200 motion-reduce:transition-none" />
        )}
      </span>
      {showLabel && <span>{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  );
}

export default ThemeProvider;
