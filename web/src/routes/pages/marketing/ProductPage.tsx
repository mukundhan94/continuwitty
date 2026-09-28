import { Link } from 'react-router-dom'
import { Card, Grid, Hero, Page, PrimaryLink } from './components/PublicStyles'
export function ProductPage() {
  return <Page><Hero><h1>A home for useful context.</h1><p>Keep decisions and source material organized, searchable, and available to the people and agents working on your project.</p><PrimaryLink to="/app/workspace">Open workspace</PrimaryLink></Hero>
    <Grid><Card><h2>Memories</h2><p>Save a decision, explanation, or handoff as an engram: a reusable piece of context with a title and content. Search, edit, archive, and restore it from the workspace.</p></Card>
      <Card><h2>Documents</h2><p>Add text or upload documents to a project. Use them as source material when finding context or preparing a handoff.</p></Card>
      <Card><h2>Projects and access</h2><p>Group related work and manage who can read or contribute. Project visibility and private visibility let you choose what to share.</p><Link to="/for-enterprise">Understand team access</Link></Card>
      <Card><h2>Agent connections</h2><p>Use personal MCP tokens with read or write scope, project restrictions, and an expiry date. Requests follow the account’s current permissions.</p><Link to="/for-developers">Connect an agent</Link></Card>
      <Card><h2>Context handoffs</h2><p>Select memories and documents, review the assembled context, then copy or download it for the next task.</p></Card>
      <Card><h2>Project transfer</h2><p>Export and import project bundles when you need to move context between environments. Review the transfer options before importing.</p></Card></Grid>
  </Page>
}
