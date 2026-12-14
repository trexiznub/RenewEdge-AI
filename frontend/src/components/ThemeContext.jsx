import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const ThemeContext = createContext(null)

const PALETTES = {
  dark: { grid: 'rgba(255,255,255,.07)', axis: '#8FA6BC', tip: '#0F2036', tipBorder: 'rgba(255,255,255,.12)', text: '#F3F9FC' },
  light: { grid: 'rgba(10,24,38,.10)', axis: '#3E5468', tip: '#FFFFFF', tipBorder: 'rgba(10,24,38,.12)', text: '#0A1826' },
}

function initial() {
  try { return localStorage.getItem('renewedge-theme') || 'dark' } catch { return 'dark' }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initial)
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    try { localStorage.setItem('renewedge-theme', theme) } catch { /* private mode */ }
  }, [theme])
  const value = useMemo(() => ({ theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), chart: PALETTES[theme] }), [theme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
