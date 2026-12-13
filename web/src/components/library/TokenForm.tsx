import styled from 'styled-components'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { McpTokenCreateRequest, McpTokenScope, ProjectRecord } from '../../api/types'
import { Field, Message, Panel, Row, Secondary, Stack } from './styles'

const FormPanel = styled(Panel)`
  max-width: 760px;
  fieldset { min-width: 0; border: 0; margin: 0; padding: 0; }
  legend { margin-bottom: 12px; font-weight: 600; }
  input[type='checkbox'] { width: auto; margin-right: 8px; accent-color: var(--color-accent); }
  details > summary { cursor: pointer; padding: 8px 0; }
`
interface Props {
  projects: ProjectRecord[]; project: string; tools: string[]; busy: boolean
  onCreate: (payload: McpTokenCreateRequest) => Promise<void>; onCancel: () => void
}
export function TokenForm({ projects, project, tools, busy, onCreate, onCancel }: Props) {
  const active = projects.filter(item => !item.is_archived)
  const [name, setName] = useState('My agent')
  const [scope, setScope] = useState<McpTokenScope>('read')
  const [days, setDays] = useState('90')
  const [all, setAll] = useState(false)
  const [selected, setSelected] = useState<string[]>(active.some(item => item.project_id === project) ? [project] : [])
  const [allowedTools, setAllowedTools] = useState<string[]>([])
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!all && !selected.length) return
    await onCreate({ name: name.trim(), scope, expires_in_days: Number(days), allowed_project_ids: all ? [] : selected, allowed_tools: allowedTools })
  }
  return <FormPanel><form onSubmit={submit}><Stack>
    <h3>Create a personal token</h3>
    <fieldset disabled={busy}><Stack>
      <Field>Name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Codex on my Mac" /></Field>
      <Field>Access<select value={scope} onChange={e => setScope(e.target.value as McpTokenScope)}><option value="read">Read only — find and retrieve context</option><option value="write">Read and write — also save and update context</option></select></Field>
      <Field>Expires after<select value={days} onChange={e => setDays(e.target.value)}><option value="30">30 days</option><option value="90">90 days</option><option value="365">1 year (365 days)</option></select></Field>
      <ProjectChoices projects={active} all={all} selected={selected} onAll={setAll} onChange={setSelected} />
      <details><summary>Advanced: restrict individual tools</summary><Stack><Message>Leave empty to allow all tools permitted by the access level above.</Message>{tools.map(tool => <label key={tool}><input type="checkbox" checked={allowedTools.includes(tool)} onChange={e => setAllowedTools(toggle(allowedTools, tool, e.target.checked))} /> {tool}</label>)}</Stack></details>
    </Stack></fieldset>
    <Message>A token acts as you. It cannot grant access beyond your account and project permissions.</Message>
    <Row><button disabled={busy || !name.trim() || (!all && !selected.length)}>{busy ? 'Creating…' : 'Create token'}</button><Secondary type="button" disabled={busy} onClick={onCancel}>Cancel</Secondary></Row>
  </Stack></form></FormPanel>
}
function toggle(values: string[], value: string, checked: boolean) {
  return checked ? [...values, value] : values.filter(item => item !== value)
}
function ProjectChoices({ projects, all, selected, onAll, onChange }: { projects: ProjectRecord[]; all: boolean; selected: string[]; onAll: (value: boolean) => void; onChange: (value: string[]) => void }) {
  return <fieldset><legend>Projects</legend><Stack>
    <label><input type="checkbox" checked={all} onChange={e => onAll(e.target.checked)} /> All projects I can access</label>
    {all ? <Message>Includes projects you gain access to later. Your current permissions still apply.</Message> : <>
      {!projects.length && <Message>No active projects available. Ask a project owner for access, or explicitly choose all accessible projects for future access.</Message>}
      {projects.map(item => <label key={item.project_id}><input type="checkbox" checked={selected.includes(item.project_id)} onChange={e => onChange(toggle(selected, item.project_id, e.target.checked))} /> {item.name}</label>)}
    </>}
  </Stack></fieldset>
}
