/** Model-facing rendering and mention matching for swarm board records. @module @snnh/dsh-better-swarm/board-format */
import type { SwarmBoardPost } from './board-types.ts'
import type { SwarmBoardRecord } from './board-types.ts'

/** Visible board content and derived roster state returned by a read. */
export interface BoardReadResult {
  readonly entries: readonly SwarmBoardPost[]
  readonly priority: readonly SwarmBoardPost[]
  readonly aggregated: readonly string[]
  readonly members: SwarmBoardRecord['members']
  readonly offset: number
  readonly total: number
}

/** Render one durable post as a compact model-facing line. */
export function formatBoardPost(post: SwarmBoardPost): string {
  const time = post.ts.length >= 19 ? post.ts.slice(11, 19) : post.ts
  const to = post.to === undefined ? '' : ` -> ${post.to}`
  const reply = post.replyTo === undefined ? '' : ` [re ${post.replyTo}]`
  const priority = post.priority === 'high' ? ' (!)' : ''
  return `[${post.id} ${time}]${priority} ${post.from} (${post.kind})${to}${reply}: ${post.text}`
}

/** Render a full board read for a member. */
export function formatBoardRead(read: BoardReadResult): string {
  const sections: string[] = []
  if (read.members.length > 0) {
    sections.push(`Members: ${read.members.map((member) => {
      const tags = [member.preset, member.role, `${member.provider}/${member.model}`].filter((part): part is string => part !== undefined && part.length > 0).join('/')
      return `${member.name}${tags.length > 0 ? ` (${tags})` : ''} [${member.status}]`
    }).join('; ')}`)
  }
  if (read.priority.length > 0) {
    sections.push(`Priority (private/@mention):\n${read.priority.map(formatBoardPost).join('\n')}`)
  }
  if (read.entries.length > 0) {
    sections.push(read.entries.map(formatBoardPost).join('\n'))
  }
  if (read.aggregated.length > 0) {
    sections.push(`Earlier posts (aggregated):\n${read.aggregated.map((line) => `- ${line}`).join('\n')}`)
  }
  if (sections.length === 0) {
    return read.total === 0 ? '(board is empty)' : `(no new entries; offset=${read.offset})`
  }
  return `${sections.join('\n\n')}\n(offset=${read.offset}, total=${read.total})`
}

/** Render one wait result as compact model-facing text. */
export function formatBoardWait(value: { outcome: string; entries: readonly SwarmBoardPost[]; offset: number; note?: string }): string {
  if (value.outcome === 'timeout' || value.outcome === 'terminal') {
    const label = value.outcome === 'timeout' ? '(timeout)' : '(terminal)'
    return `${label} ${value.note ?? ''}\n(offset=${value.offset})`
  }
  const lines = value.entries.map(formatBoardPost)
  if (value.note !== undefined && value.note.length > 0) lines.push(`(${value.note})`)
  return `${lines.join('\n')}\n(offset=${value.offset})`
}

/** Escape one member name for a regular expression without relying on regex-literal escapes. */
function escapeRegExp(input: string): string {
  const special = '.*+?^${}()|[]\\'
  return [...input].map((ch) => special.includes(ch) ? `\\${ch}` : ch).join('')
}

/** Exact @mention match: a member name only counts when not part of a longer identifier. */
export function mentionsMember(text: string, member: string): boolean {
  if (member.length === 0) return false
  return new RegExp(`(^|[^A-Za-z0-9_-])@${escapeRegExp(member)}(?![A-Za-z0-9_-])`).test(text)
}
