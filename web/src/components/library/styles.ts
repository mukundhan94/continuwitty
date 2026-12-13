import styled from 'styled-components'

export const Shell = styled.div`
  min-height: 100vh; display: grid; grid-template-columns: 224px minmax(0, 1fr);
  background: var(--color-bg-soft);
  @media (max-width: 760px) { grid-template-columns: 1fr; }
`
export const Sidebar = styled.aside`
  padding: 28px 20px; border-right: 1px solid var(--color-line); background: var(--color-card);
  display: flex; flex-direction: column; gap: 28px;
  h1 { font-size: 19px; letter-spacing: -0.5px; }
  nav { display: grid; gap: 6px; }
  a { color: var(--color-ink-muted); padding: 10px 12px; border-radius: 8px; text-decoration: none; font-size: 14px; }
  a.active { color: var(--color-accent); background: var(--session-active-bg); font-weight: 600; }
  footer { margin-top: auto; display: grid; gap: 12px; }
  @media (max-width: 760px) {
    border-right: 0; border-bottom: 1px solid var(--color-line); padding: 16px; gap: 16px;
    nav { display: flex; flex-wrap: wrap; } footer { display: flex; align-items: center; flex-wrap: wrap; }
  }
`
export const Content = styled.main`
  width: 100%; max-width: 1320px; margin: 0 auto; padding: 44px clamp(20px, 4vw, 64px);
  min-width: 0; display: flex; flex-direction: column; gap: 24px;
  @media (max-width: 760px) { padding: 24px 16px; }
`
export const Heading = styled.header`
  display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;
  h2 { font-size: 28px; letter-spacing: -0.8px; } p { margin: 8px 0 0; color: var(--color-ink-muted); }
`
export const Panel = styled.section`
  background: var(--color-card); border: 1px solid var(--color-line); border-radius: 12px; padding: 24px;
  min-width: 0; overflow-wrap: anywhere;
`
export const Stack = styled.div`display: grid; gap: 16px;`
export const Row = styled.div`display: flex; gap: 12px; align-items: center; flex-wrap: wrap;`
export const Field = styled.label`display: grid; gap: 8px; text-transform: none; letter-spacing: 0; font-weight: 500;`
export const Secondary = styled.button`
  background: var(--color-card); color: var(--color-ink); border: 1px solid var(--color-line); box-shadow: none;
`
export const Empty = styled(Panel)`padding: 56px 24px; text-align: center; p { color: var(--color-ink-muted); max-width: 440px; margin: 12px auto 24px; }`
export const Message = styled.p`margin: 0; color: var(--color-ink-muted); font-size: 14px;`
export const ErrorMessage = styled.p.attrs({ role: 'alert' })`color: var(--color-error); overflow-wrap: anywhere;`
export const MemoryGrid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 16px;
`
export const MemoryCard = styled.button`
  display: flex; align-items: flex-start; text-align: left; flex-direction: column; gap: 14px;
  padding: 24px; border-radius: 12px; background: var(--color-card); color: var(--color-ink);
  border: 1px solid var(--color-line); box-shadow: none; min-height: 190px;
  h3 { font-size: 17px; line-height: 1.4; overflow-wrap: anywhere; }
  p { font-weight: 400; color: var(--color-ink-muted); margin: 0; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  small { font-weight: 400; color: var(--color-ink-muted); margin-top: auto; }
  &:hover { border-color: var(--color-accent); box-shadow: var(--shadow-panel); transform: none; }
`
export const Reading = styled(Panel)`
  line-height: 1.8; max-width: 880px;
  h1,h2,h3 { margin: 24px 0 12px; } pre { overflow: auto; padding: 16px; background: var(--surface-mute); border-radius: 8px; }
  a { color: var(--color-accent); } img { max-width: 100%; } table { display: block; overflow: auto; }
`
