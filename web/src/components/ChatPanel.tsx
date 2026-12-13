import type { FormEvent, KeyboardEvent } from 'react'
import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import styled from 'styled-components'
import { EmptyChatState } from './EmptyChatState'

import type {
  ChatDebugTrace,
  ChatMessage,
  ChatSession,
  ChatSourceReference,
  EngramTracePath,
  ChatTimelineEvent,
} from '../api/types'
import {
  ChatMessageBubble,
  ErrorText,
  GlassPane,
  MessageRole,
  MessageText,
  MutedText,
  PaneHeader,
  SectionDivider,
  SourceStrip,
  SourceTitle,
  TranscriptRail,
} from '../styles/primitives'

const HeaderBlock = styled.div`
  display: grid;
  gap: 0.2rem;
`

const ActionRow = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
`

const ComposerActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  flex-wrap: wrap;
`

const RecallControls = styled.div`
  display: grid;
  gap: 0.45rem;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  align-items: end;
`

const RecallControl = styled.label`
  display: grid;
  gap: 0.25rem;
  font-size: 0.78rem;
  color: var(--color-ink-muted);
`

const RecallCheckbox = styled.label`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  color: var(--color-ink-muted);
`

const TracePathList = styled.ul`
  margin: 0;
  padding-left: 1rem;
  display: grid;
  gap: 0.25rem;
`

const ComposerForm = styled.form`
  display: grid;
  gap: 0.5rem;
  padding-top: 0.2rem;
`

const DebugPanel = styled.details`
  border: 1px dashed var(--color-line);
  border-radius: 10px;
  padding: 0.45rem 0.55rem;
  background: var(--surface-raised);
  display: grid;
  gap: 0.35rem;
  min-height: 0;

  &[open] {
    max-height: min(46vh, 34rem);
    overflow: hidden;
  }
`

const DebugPanelBody = styled.div`
  display: grid;
  gap: 0.35rem;
  min-height: 0;
  overflow: auto;
  padding-right: 0.2rem;
`

const DebugGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.35rem 0.6rem;
  font-size: 0.78rem;
  color: var(--color-ink-muted);
`

const DebugLabel = styled.strong`
  color: var(--color-ink);
  font-weight: 700;
`

const DebugBlock = styled.pre`
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.45;
  white-space: pre-wrap;
  background: var(--markdown-code-bg);
  border-radius: 8px;
  padding: 0.45rem 0.55rem;
  max-height: min(34vh, 24rem);
  overflow: auto;
`

const TimelineStrip = styled.div`
  border-top: 1px dashed var(--color-line);
  padding-top: 0.5rem;
  display: grid;
  gap: 0.4rem;
`

const TimelineList = styled.ul`
  margin: 0;
  padding-left: 0;
  list-style: none;
  max-height: 12rem;
  overflow: auto;
  display: grid;
  gap: 0.3rem;
`

const TimelineItem = styled.li`
  border: 1px solid var(--color-line);
  border-radius: 8px;
  background: var(--surface-raised);
  padding: 0.38rem 0.45rem;
  display: grid;
  gap: 0.2rem;
`

const TimelineMeta = styled.p`
  font-size: 0.72rem;
  color: var(--color-ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
`

interface ChatPanelProps {
  session: ChatSession | null
  messages: ChatMessage[]
  pendingUserText: string | null
  streamingAssistantText: string
  composerText: string
  sending: boolean
  error: string | null
  sourceReferences: ChatSourceReference[]
  usedEngramLinkIds?: string[]
  engramTracePaths?: EngramTracePath[]
  debugTrace: ChatDebugTrace | null
  timelineEvents: ChatTimelineEvent[]
  showDebugTrace?: boolean
  showTimeline?: boolean
  linkRecallEnabled?: boolean
  linkRecallDepth?: number
  linkRecallMaxNeighbors?: number
  onLinkRecallEnabledChange?: (value: boolean) => void
  onLinkRecallDepthChange?: (value: number) => void
  onLinkRecallMaxNeighborsChange?: (value: number) => void
  onComposerChange: (value: string) => void
  onSend: () => Promise<void>
  onRetry: () => Promise<void>
  onOpenSaveModal: () => void
  onContinueSession: () => Promise<void>
}

interface PanelHeaderProps {
  session: ChatSession | null
  sending: boolean
  hasSession: boolean
  onOpenSaveModal: () => void
  onContinueSession: () => Promise<void>
}

interface TranscriptSectionProps {
  messages: ChatMessage[]
  pendingUserText: string | null
  streamingAssistantText: string
  hasSession: boolean
  sourceReferences: ChatSourceReference[]
  usedEngramLinkIds: string[]
  engramTracePaths: EngramTracePath[]
}

interface DebugTracePanelProps {
  debugTrace: ChatDebugTrace
}

interface TimelineSectionProps {
  timelineEvents: ChatTimelineEvent[]
}

interface TimelineRenderItem {
  key: string
  eventType: string
  title: string
  abstract: string
  createdAt: string
  groupedEvents: number
  mergedCount: number | null
}

interface ComposerSectionProps {
  hasSession: boolean
  sending: boolean
  composerText: string
  linkRecallEnabled: boolean
  linkRecallDepth: number
  linkRecallMaxNeighbors: number
  onComposerChange: (value: string) => void
  onLinkRecallEnabledChange: (value: boolean) => void
  onLinkRecallDepthChange: (value: number) => void
  onLinkRecallMaxNeighborsChange: (value: number) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  onComposerKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onRetry: () => Promise<void>
}

interface RecallControlsSectionProps {
  hasSession: boolean
  sending: boolean
  linkRecallEnabled: boolean
  linkRecallDepth: number
  linkRecallMaxNeighbors: number
  onLinkRecallEnabledChange: (value: boolean) => void
  onLinkRecallDepthChange: (value: number) => void
  onLinkRecallMaxNeighborsChange: (value: number) => void
}

function MessageBubble({ role, text }: { role: string; text: string }) {
  const markdownComponents: Components = {
    a: ({ node, ...props }) => {
      void node
      return <a {...props} rel="noreferrer" target="_blank" />
    },
  }

  return (
    <ChatMessageBubble $role={role}>
      <MessageRole>{role}</MessageRole>
      <MessageText>
        <ReactMarkdown components={markdownComponents} remarkPlugins={[remarkGfm, remarkBreaks]}>
          {text || '(empty)'}
        </ReactMarkdown>
      </MessageText>
    </ChatMessageBubble>
  )
}

function isEnterSubmitKey(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
  return event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !event.repeat
}

function canSubmitComposer(hasSession: boolean, sending: boolean, composerText: string): boolean {
  return hasSession && !sending && composerText.trim().length > 0
}

function clampInputNumber(value: number, minValue: number, maxValue: number): number {
  if (!Number.isFinite(value)) {
    return minValue
  }
  if (value < minValue) {
    return minValue
  }
  if (value > maxValue) {
    return maxValue
  }
  return Math.trunc(value)
}

function compactTraceNode(nodeId: string): string {
  if (nodeId.length <= 12) {
    return nodeId
  }
  return `${nodeId.slice(0, 6)}...${nodeId.slice(-4)}`
}

function tokenSourceLabel(debugTrace: ChatDebugTrace): string {
  return debugTrace.llm_calls[0]?.token_usage_is_estimated ? 'estimated' : 'provider'
}

function formatTimelineType(eventType: string): string {
  const labels: Record<string, string> = {
    autosave_snapshot: 'Autosave Snapshot',
    manual_snapshot: 'Manual Snapshot',
    consolidation: 'Consolidation',
    consolidation_merge: 'Consolidation Merge',
    consolidation_group: 'Consolidation Group',
  }
  return labels[eventType] ?? eventType.replaceAll('_', ' ')
}

function isConsolidationTimelineEvent(eventType: string): boolean {
  return (
    eventType === 'consolidation' ||
    eventType === 'consolidation_merge' ||
    eventType === 'consolidation_group'
  )
}

function normalizedMergedCount(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function buildTimelineRenderEvents(timelineEvents: ChatTimelineEvent[]): TimelineRenderItem[] {
  const rendered: TimelineRenderItem[] = []
  const groupedIndexByKey = new Map<string, number>()

  for (const event of timelineEvents) {
    const groupKey = (event.consolidation_group_key || '').trim()
    const mergedCount = normalizedMergedCount(event.consolidation_merged_count)

    if (!groupKey || !isConsolidationTimelineEvent(event.event_type)) {
      rendered.push({
        key: event.event_id,
        eventType: event.event_type,
        title: event.title,
        abstract: event.abstract,
        createdAt: event.created_at,
        groupedEvents: 1,
        mergedCount,
      })
      continue
    }

    const existingIndex = groupedIndexByKey.get(groupKey)
    const currentMerged = mergedCount ?? 1
    if (existingIndex === undefined) {
      rendered.push({
        key: `consolidation-group:${groupKey}`,
        eventType: 'consolidation_group',
        title: 'Consolidation Group',
        abstract: `Group ${groupKey}: 1 consolidation snapshot (${currentMerged} merged engrams).`,
        createdAt: event.created_at,
        groupedEvents: 1,
        mergedCount: currentMerged,
      })
      groupedIndexByKey.set(groupKey, rendered.length - 1)
      continue
    }

    const existing = rendered[existingIndex]
    const groupedEvents = existing.groupedEvents + 1
    const nextMergedCount = (existing.mergedCount ?? existing.groupedEvents) + currentMerged
    rendered[existingIndex] = {
      ...existing,
      abstract: `Group ${groupKey}: ${groupedEvents} consolidation snapshots (${nextMergedCount} merged engrams).`,
      groupedEvents,
      mergedCount: nextMergedCount,
    }
  }

  return rendered
}

function buildTimelineMeta(event: TimelineRenderItem): string {
  const parts = [formatTimelineType(event.eventType), new Date(event.createdAt).toLocaleString()]
  if (event.groupedEvents > 1) {
    parts.push(`${event.groupedEvents} grouped`)
  } else if (event.mergedCount && event.mergedCount > 1) {
    parts.push(`${event.mergedCount} merged`)
  }
  return parts.join(' · ')
}

function PanelHeader({ session, sending, hasSession, onOpenSaveModal, onContinueSession }: PanelHeaderProps) {
  return (
    <PaneHeader as="header">
      <HeaderBlock>
        <h2 className="font-display text-base font-semibold tracking-[0.02em] text-ink">
          {session ? session.title : 'Select or create a session'}
        </h2>
        <MutedText>
          {session ? `${session.provider}/${session.model_id} · ${session.visibility_scope}` : 'No active session'}
        </MutedText>
      </HeaderBlock>

      <ActionRow>
        <button type="button" onClick={onOpenSaveModal} disabled={!hasSession || sending}>
          Save as Engram
        </button>
        <button type="button" onClick={onContinueSession} disabled={!hasSession || sending}>
          Continue in New Chat
        </button>
      </ActionRow>
    </PaneHeader>
  )
}

function TranscriptSection({
  messages,
  pendingUserText,
  streamingAssistantText,
  hasSession,
  sourceReferences,
  usedEngramLinkIds,
  engramTracePaths,
}: TranscriptSectionProps) {
  return (
    <>
      <TranscriptRail>
        {messages.map((message) => (
          <MessageBubble key={message.message_id} role={message.role} text={message.content_text} />
        ))}

        {pendingUserText ? <MessageBubble role="user" text={pendingUserText} /> : null}
        {streamingAssistantText ? <MessageBubble role="assistant" text={streamingAssistantText} /> : null}
        {!hasSession ? <MutedText>Session messages will appear here.</MutedText> : null}
      </TranscriptRail>

      {sourceReferences.length > 0 ? (
        <SourceStrip>
          <SourceTitle>Source references used:</SourceTitle>
          <ul>
            {sourceReferences.map((ref) => (
              <li key={`${ref.engram_id}-${ref.url}`}>
                <a href={ref.url} target="_blank" rel="noreferrer">
                  {ref.title || ref.url}
                </a>
                <span> ({ref.engram_title})</span>
              </li>
            ))}
          </ul>
        </SourceStrip>
      ) : null}

      {usedEngramLinkIds.length > 0 || engramTracePaths.length > 0 ? (
        <SourceStrip data-testid="trace-path-strip">
          <SourceTitle>Linked trace paths used:</SourceTitle>
          <MutedText>
            {usedEngramLinkIds.length} links across {engramTracePaths.length} paths.
          </MutedText>
          {engramTracePaths.length > 0 ? (
            <TracePathList>
              {engramTracePaths.slice(0, 5).map((trace) => (
                <li key={`${trace.root_engram_id}-${trace.target_engram_id}-${trace.depth}`}>
                  {trace.engram_ids.map(compactTraceNode).join(' -> ')} (depth {trace.depth}, score{' '}
                  {trace.score.toFixed(2)})
                </li>
              ))}
            </TracePathList>
          ) : null}
        </SourceStrip>
      ) : null}
    </>
  )
}

function DebugTracePanel({ debugTrace }: DebugTracePanelProps) {
  return (
    <DebugPanel>
      <summary>Debug Trace</summary>
      <DebugPanelBody>
        <DebugGrid>
          <span>
            <DebugLabel>Total:</DebugLabel> {debugTrace.total_duration_ms.toFixed(1)} ms
          </span>
          <span>
            <DebugLabel>Context:</DebugLabel> {debugTrace.context_duration_ms.toFixed(1)} ms
          </span>
          <span>
            <DebugLabel>Embeds:</DebugLabel> {debugTrace.embedding_calls.length}
          </span>
          <span>
            <DebugLabel>LLM Call:</DebugLabel> {debugTrace.llm_call_duration_ms.toFixed(1)} ms
          </span>
          <span>
            <DebugLabel>Input Tokens:</DebugLabel> {debugTrace.llm_calls[0]?.token_usage?.input_tokens ?? 0}
          </span>
          <span>
            <DebugLabel>Output Tokens:</DebugLabel> {debugTrace.llm_calls[0]?.token_usage?.output_tokens ?? 0}
          </span>
          <span>
            <DebugLabel>Token Source:</DebugLabel> {tokenSourceLabel(debugTrace)}
          </span>
        </DebugGrid>
        <DebugBlock>{JSON.stringify(debugTrace, null, 2)}</DebugBlock>
      </DebugPanelBody>
    </DebugPanel>
  )
}

function TimelineSection({ timelineEvents }: TimelineSectionProps) {
  const renderEvents = buildTimelineRenderEvents(timelineEvents)

  return (
    <TimelineStrip>
      <SourceTitle>Lifecycle Timeline</SourceTitle>
      {renderEvents.length === 0 ? (
        <MutedText>No lifecycle events yet.</MutedText>
      ) : (
        <TimelineList>
          {renderEvents.map((event) => (
            <TimelineItem key={event.key} data-testid="timeline-item">
              <TimelineMeta>{buildTimelineMeta(event)}</TimelineMeta>
              <strong>{event.title}</strong>
              <MutedText>{event.abstract}</MutedText>
            </TimelineItem>
          ))}
        </TimelineList>
      )}
    </TimelineStrip>
  )
}

function ComposerSection({
  hasSession,
  sending,
  composerText,
  linkRecallEnabled,
  linkRecallDepth,
  linkRecallMaxNeighbors,
  onComposerChange,
  onLinkRecallEnabledChange,
  onLinkRecallDepthChange,
  onLinkRecallMaxNeighborsChange,
  onSubmit,
  onComposerKeyDown,
  onRetry,
}: ComposerSectionProps) {
  return (
    <ComposerForm onSubmit={(event) => void onSubmit(event)}>
      <details>
        <summary>Memory recall settings</summary>
      <RecallControlsSection
        hasSession={hasSession}
        sending={sending}
        linkRecallEnabled={linkRecallEnabled}
        linkRecallDepth={linkRecallDepth}
        linkRecallMaxNeighbors={linkRecallMaxNeighbors}
        onLinkRecallEnabledChange={onLinkRecallEnabledChange}
        onLinkRecallDepthChange={onLinkRecallDepthChange}
        onLinkRecallMaxNeighborsChange={onLinkRecallMaxNeighborsChange}
      />
      </details>

      <textarea
        aria-label="Message"
        value={composerText}
        onChange={(event) => onComposerChange(event.target.value)}
        onKeyDown={onComposerKeyDown}
        rows={3}
        placeholder={hasSession ? 'Ask something and stream a response...' : 'Create a session first'}
        disabled={!hasSession || sending}
      />

      <ComposerActions>
        <button type="submit" disabled={!canSubmitComposer(hasSession, sending, composerText)}>
          {sending ? 'Streaming...' : 'Send'}
        </button>
        <button type="button" onClick={onRetry} disabled={!hasSession || sending}>
          Retry Last Prompt
        </button>
      </ComposerActions>
    </ComposerForm>
  )
}

function RecallControlsSection({
  hasSession,
  sending,
  linkRecallEnabled,
  linkRecallDepth,
  linkRecallMaxNeighbors,
  onLinkRecallEnabledChange,
  onLinkRecallDepthChange,
  onLinkRecallMaxNeighborsChange,
}: RecallControlsSectionProps) {
  const controlsDisabled = !hasSession || sending
  const numericDisabled = controlsDisabled || !linkRecallEnabled

  return (
    <RecallControls>
      <RecallCheckbox>
        <input
          checked={linkRecallEnabled}
          disabled={controlsDisabled}
          onChange={(event) => onLinkRecallEnabledChange(event.target.checked)}
          type="checkbox"
        />
        Link Recall
      </RecallCheckbox>
      <RecallControl>
        Recall Depth
        <input
          data-testid="link-recall-depth-input"
          disabled={numericDisabled}
          min={1}
          max={3}
          onChange={(event) =>
            onLinkRecallDepthChange(clampInputNumber(Number(event.target.value), 1, 3))
          }
          type="number"
          value={linkRecallDepth}
        />
      </RecallControl>
      <RecallControl>
        Max Neighbors
        <input
          data-testid="link-recall-neighbors-input"
          disabled={numericDisabled}
          min={1}
          max={24}
          onChange={(event) =>
            onLinkRecallMaxNeighborsChange(clampInputNumber(Number(event.target.value), 1, 24))
          }
          type="number"
          value={linkRecallMaxNeighbors}
        />
      </RecallControl>
    </RecallControls>
  )
}

export function ChatPanel({
  session,
  messages,
  pendingUserText,
  streamingAssistantText,
  composerText,
  sending,
  error,
  sourceReferences,
  usedEngramLinkIds = [],
  engramTracePaths = [],
  debugTrace,
  timelineEvents,
  showDebugTrace = true,
  showTimeline = true,
  linkRecallEnabled = true,
  linkRecallDepth = 1,
  linkRecallMaxNeighbors = 8,
  onLinkRecallEnabledChange = () => undefined,
  onLinkRecallDepthChange = () => undefined,
  onLinkRecallMaxNeighborsChange = () => undefined,
  onComposerChange,
  onSend,
  onRetry,
  onOpenSaveModal,
  onContinueSession,
}: ChatPanelProps) {
  const hasSession = Boolean(session)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onSend()
  }

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isEnterSubmitKey(event)) {
      return
    }
    if (!canSubmitComposer(hasSession, sending, composerText)) {
      return
    }
    event.preventDefault()
    void onSend()
  }

  if (!hasSession) return <EmptyChatState />

  return (
    <GlassPane data-testid="chat-panel">
      <PanelHeader
        session={session}
        sending={sending}
        hasSession={hasSession}
        onOpenSaveModal={onOpenSaveModal}
        onContinueSession={onContinueSession}
      />

      <SectionDivider />

      <TranscriptSection
        messages={messages}
        pendingUserText={pendingUserText}
        streamingAssistantText={streamingAssistantText}
        hasSession={hasSession}
        sourceReferences={sourceReferences}
        usedEngramLinkIds={usedEngramLinkIds}
        engramTracePaths={engramTracePaths}
      />

      {showDebugTrace && debugTrace ? <DebugTracePanel debugTrace={debugTrace} /> : null}

      {showTimeline ? <TimelineSection timelineEvents={timelineEvents} /> : null}

      <ComposerSection
        hasSession={hasSession}
        sending={sending}
        composerText={composerText}
        linkRecallEnabled={linkRecallEnabled}
        linkRecallDepth={linkRecallDepth}
        linkRecallMaxNeighbors={linkRecallMaxNeighbors}
        onComposerChange={onComposerChange}
        onLinkRecallEnabledChange={onLinkRecallEnabledChange}
        onLinkRecallDepthChange={onLinkRecallDepthChange}
        onLinkRecallMaxNeighborsChange={onLinkRecallMaxNeighborsChange}
        onSubmit={handleSubmit}
        onComposerKeyDown={handleComposerKeyDown}
        onRetry={onRetry}
      />

      {error ? <ErrorText>{error}</ErrorText> : null}
    </GlassPane>
  )
}
