import type { McpTokenSummary, ProjectRecord } from '../../api/types'
import { Message, Panel, Row, Secondary, Stack } from './styles'

export function TokenList({ tokens, projects, busy, onRevoke }: { tokens: McpTokenSummary[]; projects: ProjectRecord[]; busy: boolean; onRevoke: (id: string) => Promise<void> }) {
  if (!tokens.length) return <Panel><Stack><h3>No access tokens yet</h3><Message>Connect an agent to create its first personal token. Use a separate token for each agent or device so you can revoke access independently.</Message></Stack></Panel>
  return <Stack>{tokens.map(token => <Panel key={token.token_id}><Stack>
    <Row><h3>{token.name}</h3><Message>{tokenStatus(token)}</Message></Row>
    <Message>{token.scope === 'write' ? 'Read and write' : 'Read only'} · {projectNames(token, projects)}</Message>
    <Message>Expires {new Date(token.expires_at).toLocaleDateString()} · {token.last_used_at ? `Last token use ${new Date(token.last_used_at).toLocaleString()}` : 'No token use recorded'}</Message>
    {token.allowed_tools.length > 0 && <details><summary>Tool restrictions</summary><Message>{token.allowed_tools.join(', ')}</Message></details>}
    {!token.revoked_at && <Row><Secondary disabled={busy} onClick={() => void onRevoke(token.token_id)}>Revoke {token.name}</Secondary></Row>}
  </Stack></Panel>)}</Stack>
}
function projectNames(token: McpTokenSummary, projects: ProjectRecord[]) {
  if (!token.allowed_project_ids.length) return 'All projects you can access'
  return token.allowed_project_ids.map(id => projects.find(item => item.project_id === id)?.name || id).join(', ')
}
function tokenStatus(token: McpTokenSummary) {
  if (token.revoked_at) return 'Revoked'
  if (new Date(token.expires_at).getTime() <= Date.now()) return 'Expired'
  return token.is_active ? 'Active credential' : 'Inactive'
}
