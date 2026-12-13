import { Link } from 'react-router-dom'
import { Card, Grid, Hero, Page, PrimaryLink } from './components/PublicStyles'
export function ForEnterprisePage() {
  return <Page><Hero><h1>Shared context, clear access.</h1><p>Run one server for your team. Invite people to projects and let each person connect their own agents.</p><PrimaryLink to="/login">Sign in to this server</PrimaryLink></Hero>
    <Grid><Card><h2>Invite a teammate</h2><p>Administrators create an invitation for a new username, a project, and viewer or editor access. Links work once and expire within seven days.</p><p>Share a reachable server address. A localhost link cannot connect a teammate on another machine.</p><Link to="/pricing">Choose a hosting approach</Link></Card>
      <Card><h2>Choose project access</h2><p>Viewers can read shared context. Editors can also contribute. Use Projects → Manage access to update existing memberships.</p><p>Account roles are separate: members use existing projects, creators can create projects, and administrators manage the server.</p></Card>
      <Card><h2>Use individual credentials</h2><p>Each teammate creates their own MCP token. Limit its scope and projects, set its expiry, and revoke it when no longer needed.</p><Link to="/for-developers">Set up personal agent access</Link></Card>
      <Card><h2>Manage departures</h2><p>Administrators can deactivate an account to block subsequent sign-in and MCP requests. Reactivation restores access through any credentials that remain valid; revoke tokens separately when required.</p></Card></Grid>
    <Card><h2>Plan your deployment</h2><p>A shared server needs a reachable address, managed credentials, backups, and a maintained database. Public hosting and identity-provider setup depend on your deployment; this app does not provision them automatically.</p><Link to="/pricing">Read hosting guidance</Link></Card>
  </Page>
}
