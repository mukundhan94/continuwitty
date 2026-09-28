import { Link } from 'react-router-dom'
import { Card, Hero, Page, PrimaryLink } from './components/PublicStyles'
export function HowItWorksPage() {
  return <Page><Hero><h1>From a decision to reusable context.</h1><p>Start with a project, save what matters, and let your team and agents use it on the next task.</p></Hero>
    <Card><h2>1. Join this server</h2><p>Have an account? Sign in. New teammates use an invitation from their administrator to set a password, then sign in with that account.</p><PrimaryLink to="/login">Sign in</PrimaryLink></Card>
    <Card><h2>2. Choose a project</h2><p>Your project keeps related context together. Creators can create projects; invited members start with the project shared in their invitation.</p></Card>
    <Card><h2>3. Save something useful</h2><p>Open Memories to record a decision or explanation. Add supporting source material in Documents. Choose private or project visibility deliberately.</p></Card>
    <Card><h2>4. Connect an agent</h2><p>Create a personal access token and configure your agent to use this server. Its access is bounded by your account, project membership, and token restrictions.</p><Link to="/for-developers">Follow the agent setup guide</Link></Card>
    <Card><h2>5. Continue the work</h2><p>Ask the agent to find relevant context before starting, and save useful outcomes afterward. You can also review selected context in Transfer and prepare a handoff yourself.</p><Link to="/app/workspace">Go to your workspace</Link></Card>
  </Page>
}
