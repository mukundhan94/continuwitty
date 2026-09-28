import { useCallback, useEffect, useState } from 'react'
import { createMcpToken, listAvailableMcpProjects, listAvailableMcpTools, listMcpTokens, revokeMcpToken } from '../../api/mcpTokens'
import type { McpTokenCreateRequest, McpTokenCreateResponse, McpTokenSummary } from '../../api/types'
import { describeError } from '../../utils/errors'
import { AdminMcpTokenPanel } from '../AdminMcpTokenPanel'
import { Heading, Message } from './styles'

export function AccessPage() {
  const [tokens, setTokens] = useState<McpTokenSummary[]>([])
  const [tools, setTools] = useState<string[]>([])
  const [projects, setProjects] = useState<string[]>([])
  const [latest, setLatest] = useState<McpTokenCreateResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const refresh = useCallback(async () => {
    setLoading(true); setError(null)
    try { const [list, availableTools, availableProjects] = await Promise.all([listMcpTokens(), listAvailableMcpTools(), listAvailableMcpProjects()]); setTokens(list); setTools(availableTools); setProjects(availableProjects) }
    catch (failure) { setError(describeError(failure)) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  async function create(payload: McpTokenCreateRequest) {
    setCreating(true); setError(null)
    try { setLatest(await createMcpToken(payload)); setTokens(await listMcpTokens()) }
    catch (failure) { setError(describeError(failure)) }
    finally { setCreating(false) }
  }
  async function revoke(id: string) {
    if (!window.confirm('Revoke this token? Agents using it will lose access.')) return
    try { await revokeMcpToken(id); if (latest?.token_id === id) setLatest(null); await refresh() }
    catch (failure) { setError(describeError(failure)) }
  }
  return <><Heading><div><h2>Access tokens</h2><p>Your personal tokens let agents act with your permissions.</p></div></Heading><Message>Only your tokens appear here. Project and tool restrictions can narrow your access; they cannot grant extra permissions. For guided local setup and connection tests, use Connect agents in the macOS menu bar. A token does not indicate a live agent connection.</Message><AdminMcpTokenPanel variant="inline" isOpen loading={loading} optionsLoading={loading} creating={creating} tokens={tokens} latestToken={latest} error={error} availableTools={tools} availableProjects={projects} onClose={() => setLatest(null)} onRefresh={refresh} onCreate={create} onRevoke={revoke} /></>
}
