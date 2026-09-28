import { AccessDiagram, MemoryLoop } from './components/ContextDiagrams'
import { Link } from 'react-router-dom'
import { Card, Grid, Hero, Page, PrimaryLink, Section } from './components/PublicStyles'
export function HowItWorksPage() {
  return <Page><Hero><h1>From a decision to reusable context.</h1><p>Start with a project, save what matters, and let your team and agents use it on the next task.</p></Hero>
    <Section><h2>The memory loop</h2><MemoryLoop /></Section>
    <Section><h2>What is an engram?</h2><p>An engram is a saved piece of useful context: a decision, explanation, or handoff that can be found and reused later. It is not the agent’s entire chat history.</p><Grid>
      <Card><h3>Example: a deployment decision</h3><p><strong>Decision:</strong> keep the database private and route web traffic through HTTPS.</p><p><strong>Why:</strong> teammates need remote access without exposing the database.</p><p><strong>Next step:</strong> document the backup and recovery process.</p></Card>
      <Card><h3>From repeated explanation to shared context</h3><p>Without a saved record, a teammate may need to reconstruct the decision from old conversations.</p><p>With a project memory, they can retrieve the reasoning, check its source material, and update it when the plan changes.</p><p>Review retrieved context for accuracy and freshness before acting on it.</p></Card>
    </Grid></Section>
    <Section><h2>One server, different ways to connect</h2><AccessDiagram /></Section>
    <Section><h2>A handoff between teammates and agents</h2><Card><ol>
      <li><strong>Alice saves the decision.</strong> She gives the memory project visibility so her teammates can read it.</li>
      <li><strong>Sam asks Codex to retrieve it.</strong> His personal MCP token and project membership determine what Codex can see.</li>
      <li><strong>Sam continues in Claude.</strong> Connected to the same server with permitted access, Claude can retrieve that saved context too.</li>
      <li><strong>The team records the outcome.</strong> An editor can add the new findings for the next person or agent.</li>
    </ol><p>This is a shared-memory workflow. It does not automatically synchronize live conversations or coordinate agent tasks.</p></Card></Section>
    <Section><h2>Start with your first project</h2></Section>
    <Card><h2>1. Join this server</h2><p>Have an account? Sign in. New teammates use an invitation from their administrator to set a password, then sign in with that account.</p><PrimaryLink to="/login">Sign in</PrimaryLink></Card>
    <Card><h2>2. Choose a project</h2><p>Your project keeps related context together. Creators can create projects; invited members start with the project shared in their invitation.</p></Card>
    <Card><h2>3. Save something useful</h2><p>Open Memories to record a decision or explanation. Add supporting source material in Documents. Choose private or project visibility deliberately.</p></Card>
    <Card><h2>4. Connect an agent</h2><p>Create a personal access token and configure your agent to use this server. Its access is bounded by your account, project membership, and token restrictions.</p><Link to="/for-developers">Follow the agent setup guide</Link></Card>
    <Card><h2>5. Continue the work</h2><p>Ask the agent to find relevant context before starting, and save useful outcomes afterward. You can also review selected context in Transfer and prepare a handoff yourself.</p><Link to="/app/workspace">Go to your workspace</Link></Card>
  </Page>
}
