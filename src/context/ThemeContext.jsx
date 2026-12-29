import { createContext, useContext, useLayoutEffect } from 'react';
import { useLocalStorage } from '../hooks/dataHooks';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('cp-theme', 'light');
  // useLayoutEffect applies the theme before paint, so there is no flash
  useLayoutEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggle = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
