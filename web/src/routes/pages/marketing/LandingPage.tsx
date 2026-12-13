import { MemoryLoop } from './components/ContextDiagrams'
import { Link } from 'react-router-dom'
import { Actions, Card, Eyebrow, Grid, Hero, Page, PrimaryLink, SecondaryLink, Section } from './components/PublicStyles'

export function LandingPage() {
  return <Page>
    <Hero><Eyebrow>Shared context for your team</Eyebrow><h1>Keep what matters. Pick up anywhere.</h1>
      <p>Save decisions, documents, and useful context in one place. Give your agents access through MCP so the next task starts with what your team already knows.</p>
      <Actions><PrimaryLink to="/app/workspace">Open workspace</PrimaryLink><SecondaryLink to="/how-it-works">How it works</SecondaryLink></Actions>
      <p>Joining a team? Open your invitation link to set up your account, then sign in here.</p>
    </Hero>
    <Section><h2>How your context keeps working</h2><MemoryLoop /></Section>
    <Section><h2>One project, shared understanding</h2><Grid>
      <Card><Eyebrow>Example memory</Eyebrow><h3>Why we chose Postgres</h3><p>Keep the decision, tradeoffs, and next steps together so a teammate or agent can understand the choice later.</p><p>Save privately, or share with the project when it is ready.</p><Link to="/product">Explore memories and documents</Link></Card>
      <Card><h3>Connect the tools you already use</h3><p>Set up Claude Code, Claude Desktop, Codex, Copilot CLI, or VS Code Copilot with the CLI.</p><Link to="/for-developers">Agent setup guide</Link><h3>Your server, your access rules</h3><p>Use Continuwitty on your Mac or connect to a shared server managed by your team.</p><Link to="/for-enterprise">Team access guide</Link></Card>
    </Grid></Section>
    <Card><h2>Already have an account?</h2><p>Sign in to this server to find your projects, save context, and create access tokens.</p><PrimaryLink to="/login">Sign in</PrimaryLink></Card>
  </Page>
}
