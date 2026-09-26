import type { APIRequestContext } from '@playwright/test'
import { Then, expect } from '../support/fixtures'

type Passage = { document_id: string; chunk_id: string; snippet: string }
const text = 'Identical deployment reference. Verify backups and record the rollback result.'
async function passages(client: APIRequestContext, project: string) {
  const response = await client.post('/api/v1/ingestion/query', { data: { project_id: project, query: 'deployment reference rollback', top_k: 50 } })
  expect(response.ok()).toBe(true)
  return await response.json() as Passage[]
}
async function ingest(client: APIRequestContext, project: string, title: string) {
  const response = await client.post('/api/v1/ingestion/text', { data: { project_id: project, title, text, visibility_scope: 'private' } })
  expect(response.ok(), await response.text()).toBe(true)
  return (await response.json()).document.document_id as string
}
Then('identical text can be ingested as separate documents and safely re-ingested', async ({ page }) => {
  const first = `identity-${Date.now()}`, second = `${first}-other`
  for (const project of [first, second]) {
    const response = await page.request.post('/api/v1/projects', { data: { project_id: project, name: project } })
    expect(response.ok()).toBe(true)
  }
  const original = await ingest(page.request, first, 'Shared text')
  const originalChunks = await passages(page.request, first)
  expect(originalChunks.length).toBeGreaterThan(0)
  const renamed = await ingest(page.request, first, 'Another title')
  const moved = await ingest(page.request, second, 'Shared text')
  const file = await page.request.post('/api/v1/ingestion/file', { multipart: { project_id: second, title: 'Uploaded copy', visibility_scope: 'private', file: { name: 'reference.txt', mimeType: 'text/plain', buffer: Buffer.from(text) } } })
  expect(file.ok(), await file.text()).toBe(true)
  const uploaded = (await file.json()).document.document_id as string
  expect(new Set([original, renamed, moved, uploaded]).size).toBe(4)
  expect(await ingest(page.request, first, 'Shared text')).toBe(original)
  const firstPassages = await passages(page.request, first), secondPassages = await passages(page.request, second)
  expect(new Set(firstPassages.map(row => row.document_id))).toEqual(new Set([original, renamed]))
  expect(new Set(secondPassages.map(row => row.document_id))).toEqual(new Set([moved, uploaded]))
  expect(firstPassages.filter(row => row.document_id === original).map(row => row.chunk_id).sort()).toEqual(originalChunks.map(row => row.chunk_id).sort())
  const all = [...firstPassages, ...secondPassages]
  expect(new Set(all.map(row => row.chunk_id)).size).toBe(all.length)
  for (const id of [original, renamed, moved, uploaded]) {
    const read = await page.request.get(`/api/v1/ingestion/documents/${id}`)
    expect(read.ok()).toBe(true); expect((await read.json()).content_text).toBe(text)
  }
})
