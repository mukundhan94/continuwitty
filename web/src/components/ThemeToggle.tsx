import styled from 'styled-components'
import { useThemeMode } from '../styles/useThemeMode'

const Button = styled.button`
  width: 44px; height: 44px; flex: 0 0 44px; padding: 10px; border-radius: 10px;
  background: var(--color-card); color: var(--color-ink); border: 1px solid var(--color-line);
  &:hover { color: var(--color-accent); border-color: var(--color-accent); }
`
export function ThemeToggle() {
  const { mode, toggleMode } = useThemeMode()
  const label = mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  return <Button type="button" onClick={toggleMode} aria-label={label} title={label}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {mode === 'dark' ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></> : <path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z" />}
    </svg>
  </Button>
}
