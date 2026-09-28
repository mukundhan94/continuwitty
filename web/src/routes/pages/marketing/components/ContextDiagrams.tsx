import styled from 'styled-components'

const Figure = styled.figure`
  margin: 0; display: grid; gap: 16px;
  figcaption { color: var(--color-ink-muted); line-height: 1.7; }
`
const Flow = styled.ol`
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 32px; list-style: none; margin: 0; padding: 0;
  li { position: relative; min-width: 0; border: 1px solid var(--color-line); background: var(--color-card); border-radius: 12px; padding: 24px; display: grid; align-content: start; gap: 12px; }
  h3 { color: var(--color-ink); } p { color: var(--color-ink-muted); }
  .number { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; color: var(--color-accent); background: var(--session-active-bg); font-weight: 700; }
  .arrow { position: absolute; right: -27px; top: 50%; color: var(--color-accent); font-size: 24px; }
  @media (max-width: 800px) {
    grid-template-columns: 1fr;
    .arrow { right: calc(50% - 12px); top: auto; bottom: -34px; transform: rotate(90deg); }
  }
`
interface Step { title: string; body: string }
function Diagram({ label, steps, caption }: { label: string; steps: Step[]; caption: string }) {
  return <Figure aria-label={label}><Flow>{steps.map((step, index) => <li key={step.title}>
    <span className="number" aria-hidden="true">{index + 1}</span><h3>{step.title}</h3><p>{step.body}</p>
    {index < steps.length - 1 && <span className="arrow" aria-hidden="true">→</span>}
  </li>)}</Flow><figcaption>{caption}</figcaption></Figure>
}
export function MemoryLoop() {
  return <Diagram label="The memory loop" steps={[
    { title: 'Capture', body: 'Save a useful decision, explanation, or source document.' },
    { title: 'Organize', body: 'Choose its project and who can access it.' },
    { title: 'Retrieve', body: 'Find relevant context in the workspace or through an agent.' },
    { title: 'Continue', body: 'Use that context on the next task and save what changes.' },
  ]} caption="Back to capture: new decisions improve the context available for the next task. Ask your agent to read and save context explicitly; connecting MCP alone does not capture every conversation." />
}
export function AccessDiagram() {
  return <Diagram label="How people and agents access shared memory" steps={[
    { title: 'People & agents', body: 'People use the web UI. Claude, Codex, and Copilot connect through MCP.' },
    { title: 'Access checks', body: 'An account and its project permissions determine access. MCP tokens can restrict it further.' },
    { title: 'Your server', body: 'One Continuwitty server stores and retrieves project memories and documents.' },
    { title: 'Useful context', body: 'The person or agent receives permitted context to use in the current task.' },
  ]} caption="MCP is the connection protocol agents use to retrieve or save context. The arrows show a request and its result; every request follows the account’s permissions and token restrictions." />
}
