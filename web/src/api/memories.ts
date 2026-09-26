import { apiJson } from './http'
import type { EngramSummary } from './types'

export interface MemoryDetail {
  project_id?: string
  owner_user_id?: string | null
  engram_id: string
  title: string
  compact_summary: string
  detailed_summary_markdown: string
  context_markdown: string
  visibility_scope: string
}
export function listMemories(project: string, offset = 0) {
  const query = new URLSearchParams({ project_id: project, limit: '48', offset: String(offset) })
  return apiJson<EngramSummary[]>(`/api/v1/engrams?${query}`)
}
export function readMemory(id: string) {
  return apiJson<MemoryDetail>(`/api/v1/engrams/${encodeURIComponent(id)}/rehydrate`)
}
export function saveMemory(project: string, title: string, body: string) {
  return apiJson<{ engram_id: string }>('/api/v1/engrams', {
    method: 'POST', body: JSON.stringify({ project_id: project, title, detailed_summary_markdown: body, visibility_scope: 'private' }),
  })
}
export function searchMemories(project: string, query: string) {
  return apiJson<EngramSummary[]>('/api/v1/engrams/query', {
    method: 'POST', body: JSON.stringify({ project_id: project, query, top_k: 50 }),
  })
}
