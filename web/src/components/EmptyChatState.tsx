import styled from 'styled-components'

import { APP_ROUTES } from '../routes/constants'
import { GlassPane, MutedText } from '../styles/primitives'

const WelcomePane = styled(GlassPane)`
  justify-content: center;
  overflow: auto;
  gap: 1rem;

  h2 { font-family: var(--font-display); font-size: 1.4rem; }
  ol { padding-left: 1.25rem; display: grid; gap: 0.75rem; }
  a { color: var(--color-accent-alt); text-underline-offset: 0.2em; }
`

export function EmptyChatState() {
  return (
    <WelcomePane data-testid="chat-panel" aria-label="Get started">
      <h2>Where would you like to continue?</h2>
      <MutedText>Select a previous session, or start a new conversation with context from your project.</MutedText>
      <ol>
        <li>Choose your project in the session creator.</li>
        <li>Choose a provider and model, then create a session.</li>
        <li>Pin useful memories or documents before sending your first message.</li>
      </ol>
      <MutedText>Chat requires a configured provider. Your saved memories and agent integrations work independently.</MutedText>
      <a href={APP_ROUTES.engrams}>Browse saved memories</a>
      <a href={APP_ROUTES.documents}>Manage project documents</a>
    </WelcomePane>
  )
}
