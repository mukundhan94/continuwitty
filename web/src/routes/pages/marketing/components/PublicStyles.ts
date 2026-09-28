import styled from 'styled-components'
import { Link } from 'react-router-dom'

export const Page = styled.div`
  max-width: 1120px; margin: 0 auto; display: grid; gap: 48px; padding: 40px 0 64px;
  h1 { font-size: clamp(2.25rem, 5vw, 4rem); line-height: 1.1; letter-spacing: -0.04em; max-width: 18ch; }
  h2 { font-size: clamp(1.5rem, 3vw, 2rem); line-height: 1.25; letter-spacing: -0.025em; }
  h3 { font-size: 1.1rem; line-height: 1.4; }
  p, li { line-height: 1.7; } p { color: var(--color-ink-muted); }
  section { min-width: 0; scroll-margin-top: 100px; }
  code { font-family: var(--font-mono); overflow-wrap: anywhere; }
  pre { background: var(--surface-mute); color: var(--color-ink); border: 1px solid var(--color-line); border-radius: 8px; padding: 16px; overflow: auto; line-height: 1.7; }
  @media (max-width: 760px) { padding-top: 20px; gap: 32px; }
`
export const Hero = styled.section`display: grid; gap: 20px; padding: 24px 0; p { max-width: 65ch; font-size: 1.1rem; }`
export const Eyebrow = styled.p`font-size: 0.8rem !important; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-accent) !important;`
export const Actions = styled.div`display: flex; flex-wrap: wrap; gap: 12px; align-items: center;`
export const PrimaryLink = styled(Link)`
  display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 12px 20px;
  border-radius: 8px; background: var(--color-accent); color: var(--color-on-accent); font-weight: 600; text-decoration: none;
  &:hover { text-decoration: underline; text-underline-offset: 4px; }
`
export const SecondaryLink = styled(PrimaryLink)`background: var(--color-card); color: var(--color-accent); border: 1px solid var(--color-accent);`
export const Grid = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 20px;`
export const Card = styled.section`
  padding: clamp(20px, 3vw, 32px); border-radius: 12px; border: 1px solid var(--color-line); background: var(--color-card);
  display: flex; flex-direction: column; align-items: flex-start; gap: 16px; min-width: 0; overflow-wrap: anywhere;
  ul, ol { padding-left: 20px; margin: 0; } li + li { margin-top: 12px; } pre { width: 100%; }
`
export const Section = styled.section`display: grid; gap: 20px;`
