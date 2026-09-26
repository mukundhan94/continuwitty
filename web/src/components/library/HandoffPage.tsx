import { useState } from 'react'
import { HandoffChoice } from './handoffStyles'
import { HandoffPicker } from './HandoffPicker'
import { downloadHandoff, sourceKey } from './handoffText'
import { useHandoff } from './useHandoff'
import { ErrorMessage, Field, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

function HandoffReview({ text, onEdit }: { text: string; onEdit: () => void }) {
  const [confirmed, setConfirmed] = useState(false)
  const [notice, setNotice] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(text); setNotice('Handoff copied. Paste it into your agent or message.') }
    catch { setNotice('Clipboard unavailable. Download the handoff instead.') }
  }
  function download() {
    try { downloadHandoff(text); setNotice('Handoff downloaded. Share the file with your recipient.') }
    catch { setNotice('Download failed. Try copying the handoff instead.') }
  }
  return <Stack><Heading><h2>Review handoff</h2><Secondary onClick={onEdit}>Edit selection</Secondary></Heading>
    <Message>This copy can include private material. Anyone you send it to can read it, even without project access. Later access changes cannot recall a copy.</Message>
    <Field>Handoff preview<textarea readOnly rows={20} value={text} /></Field>
    <HandoffChoice><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /><span>I reviewed this content and intend to share this copy.</span></HandoffChoice>
    <Row><button disabled={!confirmed} onClick={() => void copy()}>Copy handoff</button><Secondary disabled={!confirmed} onClick={download}>Download Markdown</Secondary></Row>
    {notice && <Message role="status">{notice}</Message>}
  </Stack>
}
export function HandoffPage({ project, onBack }: { project: string; onBack: () => void }) {
  const state = useHandoff(project)
  function back() { if (!state.dirty || window.confirm('Discard this handoff draft?')) onBack() }
  if (state.preview) return <HandoffReview text={state.preview} onEdit={state.edit} />
  return <Stack><Heading><div><h2>Create a handoff</h2><p>Give a person or agent the context they need to continue.</p></div><Secondary disabled={state.busy} onClick={back}>Back to transfer</Secondary></Heading>
    <Message>Your draft stays in this tab until you leave. Review creates a snapshot from the selected sources. Nothing is sent automatically.</Message>
    <fieldset disabled={state.busy} style={{ border: 0, padding: 0, minWidth: 0 }}><Stack>
      <Panel><Stack><Field>Handoff title<input value={state.title} maxLength={200} onChange={e => state.setTitle(e.target.value)} placeholder="Release handoff" /></Field><Field>Instructions for the recipient<textarea rows={4} value={state.instructions} onChange={e => state.setInstructions(e.target.value)} placeholder="What should they do next? Include goals, constraints, and open questions." /></Field></Stack></Panel>
      <HandoffPicker project={project} selected={state.selected} onToggle={state.toggle} />
      <Panel><Stack><h3>Selected context ({state.selected.length}/20)</h3>{!state.selected.length && <Message>Choose at least one memory or document.</Message>}{state.selected.map(item => <Row key={sourceKey(item)}><span>{item.title} · {item.kind} · {item.visibility}</span><Secondary aria-label={`Remove ${item.title}`} onClick={() => state.toggle(item)}>Remove</Secondary></Row>)}</Stack></Panel>
    </Stack></fieldset>
    {state.error && <ErrorMessage>{state.error}</ErrorMessage>}
    <Row><button disabled={state.busy || !state.title.trim() || !state.selected.length} onClick={() => void state.review()}>{state.busy ? 'Preparing handoff…' : 'Review handoff'}</button></Row>
  </Stack>
}
