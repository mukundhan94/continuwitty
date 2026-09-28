import { useState } from 'react'
import type { McpTokenCreateResponse } from '../../api/types'
import { verifyMcpToken } from '../../api/verifyMcpToken'
import { describeError } from '../../utils/errors'
import { agents, agentInstructions } from './agentInstructions'
import type { AgentID } from './agentInstructions'
import { ErrorMessage, Field, Message, Reading, Row, Secondary, Stack } from './styles'

export function AgentSetup({ issued, onDone, onVerified }: { issued: McpTokenCreateResponse; onDone: () => void; onVerified: () => Promise<void> }) {
  const [agent, setAgent] = useState<AgentID>('codex')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [verification, setVerification] = useState('')
  const [busy, setBusy] = useState(false)
  const instruction = agentInstructions(agent, window.location.origin)
  async function copy(value: string) {
    setError('')
    try { await navigator.clipboard.writeText(value); setNotice('Copied. Keep your token private.') }
    catch { setError('Clipboard unavailable. Select and copy the text manually.') }
  }
  async function verify() {
    setBusy(true); setError(''); setVerification('')
    try { const count = await verifyMcpToken(issued.token); setVerification(`Credential verified: MCP initialization succeeded and ${count} tools were returned. This checks browser-to-server access, not your agent installation.`); await onVerified() }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return <Reading><Stack>
    <h3>Connect your agent</h3>
    <Message>Copy this token now. After closing this guide, you cannot view it again; create a replacement if you lose it.</Message>
    <Field>Personal token<textarea readOnly rows={3} value={issued.token} spellCheck={false} /></Field>
    <Row><Secondary onClick={() => void copy(issued.token)}>Copy token</Secondary><Secondary disabled={busy} onClick={() => void verify()}>{busy ? 'Checking…' : 'Check credential'}</Secondary></Row>
    {notice && <Message role="status">{notice}</Message>}{error && <ErrorMessage>{error}</ErrorMessage>}{verification && <Message role="status">{verification}</Message>}
    <Field>Agent<select value={agent} onChange={e => setAgent(e.target.value as AgentID)}>{agents.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
    <p>{instruction.location}</p><pre tabIndex={0}><code>{instruction.code}</code></pre>
    <Row><Secondary onClick={() => void copy(instruction.code)}>Copy setup</Secondary><a href={instruction.docs} target="_blank" rel="noreferrer">Agent documentation</a></Row>
    <Message>Server: {window.location.origin}. Your agent must be able to reach this address. If it is localhost, open this app using the host’s reachable address before copying setup. For a hosted server, use HTTPS or your organization’s protected network.</Message>
    <Message>After setup, ask your agent: “List the Continuwitty tools and find context in my project.” Check the agent’s own MCP status if it fails. Token activity can include this browser check.</Message>
    <Row><button onClick={onDone}>Done — hide token</button></Row>
  </Stack></Reading>
}
