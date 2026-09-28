import { Link } from 'react-router-dom'
import { Card, Grid, Hero, Page } from './components/PublicStyles'
export function PricingPage() {
  return <Page><Hero><h1>Choose where your context lives.</h1><p>This app connects to a server you or your team operates. There is no plan checkout or paid subscription flow on this server.</p></Hero>
    <Grid><Card><h2>On your Mac</h2><p>Use the Homebrew CLI to run the API, MCP endpoint, web UI, and managed local Postgres.</p><pre><code>continuwitty serve</code></pre><p>The default listener is localhost. Your data stays in the local application data directory.</p></Card>
      <Card><h2>On a team network</h2><p>Run the server on a machine teammates can reach through a trusted LAN or VPN. Stop the existing instance before changing its listener.</p><pre><code>continuwitty serve --host 0.0.0.0</code></pre><p>Use a reachable hostname or IP in Invitations → Server address. That field changes generated links; it does not configure the network or firewall.</p></Card>
      <Card><h2>On a hosted server</h2><p>The deployment package combines the app, Postgres, and an HTTPS gateway. Your administrator supplies the domain, infrastructure, secrets, and backup process.</p><p>Hosting and model-provider usage can have separate costs. Ask your administrator which services this deployment uses.</p></Card></Grid>
    <Card><h2>Joining an existing team?</h2><p>You do not need to run another server. Open your invitation, create your account, and configure agents with the shared server’s address.</p><Link to="/how-it-works">Get started with your team</Link></Card>
  </Page>
}
