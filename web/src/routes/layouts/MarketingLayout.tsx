import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import styled from 'styled-components'
import { PublicRouteReset } from './PublicRouteReset'
import { useThemeMode } from '../../styles/useThemeMode'
import { MARKETING_TOP_NAV } from '../constants'
import { MarketingFooter } from '../pages/marketing/components/MarketingFooter'
import { PrimaryLink } from '../pages/marketing/components/PublicStyles'

const Shell = styled.div`min-height: 100vh; background: var(--color-bg-soft); color: var(--color-ink); display: flex; flex-direction: column;`
const Bar = styled.header`
  display: flex; align-items: center; flex-wrap: wrap; gap: 16px; padding: 16px clamp(16px, 3vw, 40px);
  border-bottom: 1px solid var(--color-line); background: var(--color-card);
`
const Brand = styled(NavLink)`font-size: 20px; font-weight: 700; color: var(--color-ink); text-decoration: none; margin-right: auto;`
const Nav = styled.nav<{ $open: boolean }>`
  display: flex; align-items: center; flex-wrap: wrap; gap: 4px;
  a { padding: 12px; color: var(--color-ink-muted); text-decoration: none; border-radius: 8px; }
  a:hover, a.active { color: var(--color-accent); background: var(--session-active-bg); text-decoration: underline; text-underline-offset: 4px; }
  @media (max-width: 1000px) { order: 5; width: 100%; display: ${({ $open }) => $open ? 'flex' : 'none'}; }
`
const Toggle = styled.button`background: var(--color-card); color: var(--color-ink); border: 1px solid var(--color-line); min-height: 44px;`
const Menu = styled(Toggle)`display: none; @media (max-width: 1000px) { display: inline-flex; }`
const Content = styled.main`flex: 1; min-width: 0; padding: 0 clamp(16px, 4vw, 48px);`
const Skip = styled.a`position: absolute; top: -100px; left: 16px; padding: 12px; background: var(--color-card); z-index: 100; &:focus { top: 8px; }`
export function MarketingLayout() {
  const [open, setOpen] = useState(false)
  const { mode, toggleMode } = useThemeMode()
  return <Shell><PublicRouteReset /><Skip href="#main-content">Skip to content</Skip><Bar>
    <Brand to="/">Continuwitty</Brand>
    <Menu aria-expanded={open} aria-controls="public-navigation" onClick={() => setOpen(!open)}>Menu</Menu>
    <Nav id="public-navigation" aria-label="Main navigation" $open={open}>{MARKETING_TOP_NAV.map(item => <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)}>{item.label}</NavLink>)}</Nav>
    <Toggle onClick={toggleMode}>{mode === 'dark' ? 'Light appearance' : 'Dark appearance'}</Toggle><PrimaryLink to="/login">Sign in</PrimaryLink>
  </Bar><Content id="main-content" tabIndex={-1}><Outlet /></Content><MarketingFooter /></Shell>
}
