import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { createMcpToken, listAvailableMcpTools, listMcpTokens, revokeMcpToken } from '../../api/mcpTokens'
import type { McpTokenCreateRequest, McpTokenCreateResponse, McpTokenSummary } from '../../api/types'
import { describeError } from '../../utils/errors'

export function usePersonalTokens() {
  const [params] = useSearchParams()
  const [tokens, setTokens] = useState<McpTokenSummary[]>([])
  const [form, setForm] = useState(params.get('setup') === '1')
  const [latest, setLatest] = useState<McpTokenCreateResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const refresh = useCallback(async () => {
    setLoading(true); setError('')
    try { setTokens(await listMcpTokens()) }
    catch (failure) { setError(describeError(failure)) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  const tools = useTokenTools(form)
  async function create(payload: McpTokenCreateRequest) {
    setBusy(true); setError('')
    try { const { token, ...summary } = await createMcpToken(payload); setLatest({ ...summary, token }); setTokens(items => [{ ...summary, is_active: true, last_used_at: null, revoked_at: null }, ...items]); setForm(false) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  async function revoke(id: string) {
    if (!window.confirm('Revoke this token? Agents using it will lose access.')) return
    setBusy(true); setError('')
    try { const revoked = await revokeMcpToken(id); setTokens(items => items.map(item => item.token_id === id ? revoked : item)); if (latest?.token_id === id) setLatest(null) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return { tokens, tools, form, setForm, latest, setLatest, error, loading, busy, refresh, create, revoke }
}

function useTokenTools(form: boolean) {
  const [tools, setTools] = useState<string[]>([])
  useEffect(() => {
    if (!form) return
    let cancelled = false
    void listAvailableMcpTools().then(items => { if (!cancelled) setTools(items) }).catch(() => { /* Basic token creation does not depend on tool discovery. */ })
    return () => { cancelled = true }
  }, [form])
  return tools
}
