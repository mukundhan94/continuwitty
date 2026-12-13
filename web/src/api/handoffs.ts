import { readMemory } from './memories'
import { readDocument } from './ingestion'

export interface HandoffSource { id: string; kind: 'memory' | 'document'; title: string; visibility: string }
export interface HandoffContent extends HandoffSource { text: string }

export async function readHandoffSources(project: string, sources: HandoffSource[]): Promise<HandoffContent[]> {
  return Promise.all(sources.map(async source => {
    if (source.kind === 'document') {
      const detail = await readDocument(source.id)
      checkProject(project, detail.document.project_id)
      return { ...source, title: detail.document.title, visibility: detail.document.visibility_scope, text: detail.content_text }
    }
    const detail = await readMemory(source.id)
    checkProject(project, detail.project_id)
    return { ...source, title: detail.title, visibility: detail.visibility_scope, text: detail.detailed_summary_markdown || detail.context_markdown || detail.compact_summary }
  }))
}
function checkProject(expected: string, actual: string | undefined) {
  if (actual !== expected) throw new Error('A selected item changed project. Remove it and select the context again.')
}
