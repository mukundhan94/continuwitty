import type { ProjectRecord } from '../../api/types'
import { usePersonalTokens } from './usePersonalTokens'
import { ClaudeSkillGuide } from './ClaudeSkillGuide'
import { TokenForm } from './TokenForm'
import { TokenList } from './TokenList'
import { AgentSetup } from './AgentSetup'
import { ErrorMessage, Heading, Message, Row, Secondary } from './styles'

export function AccessPage({ projects, project, projectsLoading }: { projects: ProjectRecord[]; project: string; projectsLoading: boolean }) {
  const { tokens, tools, form, setForm, latest, setLatest, error, loading, busy, refresh, create, revoke } = usePersonalTokens()
  function openForm() { setLatest(null); setForm(true) }
  return <>
    <Heading><div><h2>Access tokens</h2><p>Connect agents to your context, with your permissions.</p></div><Row><button disabled={loading || busy || form} onClick={openForm}>Connect an agent</button></Row></Heading>
    {error && <ErrorMessage>{error} <Secondary disabled={loading || busy} onClick={() => void refresh()}>Refresh tokens</Secondary></ErrorMessage>}
    {form && !projectsLoading && <TokenForm projects={projects} project={project} tools={tools} busy={busy || loading} onCreate={create} onCancel={() => setForm(false)} />}
    {latest && <AgentSetup issued={latest} onVerified={refresh} onDone={() => setLatest(null)} />}
    <ClaudeSkillGuide />
    <Message>Only your tokens appear here. Last use includes credential checks; it does not prove an agent is currently connected.</Message>
    {loading ? <Message role="status">Loading tokens…</Message> : <TokenList tokens={tokens} projects={projects} busy={busy} onRevoke={revoke} />}
  </>
}
