import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { MARKETING_TOP_NAV } from '../../../constants'
const Footer = styled.footer`
  border-top: 1px solid var(--color-line); background: var(--color-card); padding: 32px clamp(16px, 4vw, 48px);
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 24px; color: var(--color-ink-muted);
  nav { display: flex; flex-wrap: wrap; gap: 20px; } a { padding: 4px 0; }
`
export function MarketingFooter() {
  return <Footer><p>Continuwitty · Context that stays with your team.</p><nav aria-label="Footer navigation">{MARKETING_TOP_NAV.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}<Link to="/login">Sign in</Link></nav></Footer>
}
