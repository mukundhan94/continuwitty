import { useState } from 'react'
import { ProjectTransferPage } from '../ProjectTransferPage'
import { HandoffPage } from './HandoffPage'
import { Heading, Message, Panel, Stack } from './styles'

export function TransferPage({ project, onProjectChange }: { project: string; onProjectChange: (id: string) => void }) {
  const [handoff, setHandoff] = useState(false)
  const [notice, setNotice] = useState('')
  if (handoff) return <HandoffPage project={project} onBack={() => setHandoff(false)} />
  return <Stack><Heading><div><h2>Transfer</h2><p>Prepare context for a colleague or move a project between installations.</p></div></Heading>
    <Panel><Heading><div><h3>Hand off selected context</h3><p>Choose memories and documents, add instructions, and review a readable copy.</p></div><button onClick={() => setHandoff(true)}>Create a handoff</button></Heading></Panel>
    {notice && <Message role="status">{notice}</Message>}
    <ProjectTransferPage projectId={project} onProjectChange={onProjectChange} onNotice={setNotice} />
  </Stack>
}
