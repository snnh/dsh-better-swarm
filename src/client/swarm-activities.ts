/** Pure Client projections for the Session panel Swarm activity. @module @snnh/dsh-better-swarm/client/swarm-activities */
import type { SessionPanelActivityItem } from '@deepseek-ai/dsh-client-ui-session-panel/client'
import type { SwarmAuditEntry, SwarmBoardSnapshot, SwarmMemberSnapshot, SwarmProjectionView } from '../swarm-types.ts'
import type { SwarmKey } from './locales.ts'

/** Translator bound to the Swarm dictionary. */
export type SwarmTranslate = (key: SwarmKey, params?: Record<string, string | number>) => string

/** Short display id for one swarm. */
export function shortSwarmId(id: string): string {
  return id.startsWith('sw-') && id.length > 3 ? id.slice(3) : id
}

/** Truncate a display string with a single ellipsis. */
export function clipText(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text
}

const statusKeys: Record<SwarmMemberSnapshot['status'], SwarmKey> = {
  queued: 'activity.status.queued',
  started: 'activity.status.started',
  completed: 'activity.status.completed',
  failed: 'activity.status.failed',
  aborted: 'activity.status.aborted',
}

/** Localized member status label; unknown persisted statuses fall back to localized "unknown". */
export function memberStatusLabel(status: string, t: SwarmTranslate): string {
  const key = statusKeys[status as keyof typeof statusKeys]
  return key === undefined ? t('activity.status.unknown') : t(key)
}

const kindKeys: Record<SwarmBoardSnapshot['posts'][number]['kind'], SwarmKey> = {
  finding: 'activity.kind.finding',
  question: 'activity.kind.question',
  request: 'activity.kind.request',
  blocker: 'activity.kind.blocker',
  progress: 'activity.kind.progress',
  decision: 'activity.kind.decision',
}

/** Localized post kind label. */
export function postKindLabel(kind: string, t: SwarmTranslate): string {
  const key = kindKeys[kind as keyof typeof kindKeys]
  return key === undefined ? kind : t(key)
}

const auditKeys: Record<SwarmAuditEntry['event'], SwarmKey> = {
  roster: 'activity.audit.roster',
  started: 'activity.audit.started',
  completed: 'activity.audit.completed',
  failed: 'activity.audit.failed',
  aborted: 'activity.audit.aborted',
}

/** Localized audit event label, with the member when one is recorded. */
export function auditEventLabel(entry: SwarmAuditEntry, t: SwarmTranslate): string {
  const key = auditKeys[entry.event]
  const event = key === undefined ? entry.event : t(key)
  return entry.member === undefined ? event : t('activity.auditBy', { event, member: entry.member })
}

function countStatus(board: SwarmBoardSnapshot, status: SwarmMemberSnapshot['status']): number {
  return board.members.filter(member => member.status === status).length
}

/** Derive one board activity status from member states and its ending. */
export function boardActivityStatus(board: SwarmBoardSnapshot): 'running' | 'done' | 'failed' | 'canceled' | 'inactive' {
  if (board.synthesis?.status === 'running') return 'running'
  const active = countStatus(board, 'queued') + countStatus(board, 'started')
  if (active > 0) return 'running'
  const completed = countStatus(board, 'completed')
  const failed = countStatus(board, 'failed')
  const aborted = countStatus(board, 'aborted')
  if (failed > 0 && completed === 0) return 'failed'
  if (aborted > 0 && completed === 0) return 'canceled'
  if (completed > 0) return 'done'
  if (board.outcome === 'failed') return 'failed'
  if (board.outcome === 'aborted') return 'canceled'
  if (board.endedAt !== undefined) return 'done'
  return 'inactive'
}

/** Build one localized summary fragment for a board. */
export function boardSummary(board: SwarmBoardSnapshot, t: SwarmTranslate): string {
  const total = board.members.length
  const completed = countStatus(board, 'completed')
  const active = countStatus(board, 'queued') + countStatus(board, 'started')
  const failed = countStatus(board, 'failed')
  const aborted = countStatus(board, 'aborted')
  const parts = [t('activity.progress', { done: completed, total })]
  if (active > 0) parts.push(t('activity.activeCount', { count: active }))
  if (failed > 0) parts.push(t('activity.failedCount', { count: failed }))
  if (aborted > 0) parts.push(t('activity.abortedCount', { count: aborted }))
  return parts.join(' · ')
}

/**
 * Project one Session's Swarm view into Session panel activity items.
 * @param view - client projection value, or undefined when not yet loaded.
 * @param t - Swarm locale translator.
 * @returns one item per board plus an optional projection-failure item.
 */
export function swarmActivities(view: SwarmProjectionView | undefined, t: SwarmTranslate): SessionPanelActivityItem[] {
  if (view === undefined) return []
  const items: SessionPanelActivityItem[] = []
  const boards = [...view.swarms].reverse()
  for (const board of boards) {
    const id = shortSwarmId(board.id)
    const summary = boardSummary(board, t)
    const text = t('activity.item', { id, summary })
    const status = boardActivityStatus(board)
    const active = status === 'running'
    const description: string[] = []
    const firstTask = board.members[0]?.taskExcerpt
    if (firstTask !== undefined && firstTask.length > 0) description.push(t('activity.task', { task: clipText(firstTask, 120) }))
    description.push(t('activity.postsCount', { count: board.posts.length }))
    const progress = board.members.find(member => member.turns !== undefined || member.toolsUsed !== undefined)
    if (progress !== undefined) {
      description.push(t('activity.progressDetail', { turns: progress.turns ?? 0, tools: progress.toolsUsed ?? 0 }))
    }
    if (board.audit !== undefined && board.audit.length > 0) {
      description.push(t('activity.auditCount', { count: board.audit.length }))
    }
    if (board.synthesis !== undefined) {
      if (board.synthesis.status === 'completed') description.push(t('activity.synthesis'))
      else if (board.synthesis.status === 'running') description.push(t('activity.synthesisRunning'))
      else description.push(t('activity.synthesisFailed', { message: clipText(board.synthesis.error ?? t('activity.unknownError'), 120) }))
    }
    items.push({
      id: board.id,
      status,
      text,
      time: active ? undefined : board.endedAt ?? board.updatedAt,
      action: { kind: 'expand' },
      weight: active ? 2 : 0,
      details: {
        title: text,
        description,
      },
    })
  }
  if (view.failure !== undefined) {
    const message = t('activity.failure', { message: clipText(view.failure, 200) })
    items.push({
      id: '__swarm_failure__',
      status: 'attention',
      text: message,
      time: null,
      action: { kind: 'expand' },
      weight: 3,
      details: { title: message },
    })
  }
  return items
}
