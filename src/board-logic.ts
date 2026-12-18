/** Pure board read, digest, aggregation, and wait selection. @module @snnh/dsh-better-swarm/board-logic */
import type { ResolvedConfig } from './config.ts'
import { formatBoardRead, formatBoardWait, mentionsMember } from './board-format.ts'
import type { BoardReadResult } from './board-format.ts'
import type { SwarmBoardKind, SwarmBoardPost, SwarmBoardRecord, SwarmMemberRecord } from './board-types.ts'

/** Filters and viewer identity for one board read. */
export interface BoardReadOptions {
  readonly since?: number
  readonly viewer?: string
  readonly kind?: SwarmBoardKind
  readonly from?: string
  readonly to?: string
  readonly mine?: boolean
}

/** Outcome of one board-wait step. */
export type BoardWaitOutcome = 'hit' | 'timeout' | 'terminal'

/** Result of waiting for matching board activity. */
export interface BoardWaitResult {
  readonly outcome: BoardWaitOutcome
  readonly entries: SwarmBoardPost[]
  readonly offset: number
  readonly note?: string
}

/** Wait selector and timeout fields. */
export interface BoardWaitOptions {
  readonly viewer: string
  readonly from?: string
  readonly toMe?: boolean
  readonly any?: boolean
  readonly since?: number
  readonly timeoutSeconds?: number
}

function utf8Bytes(text: string): number {
  return Buffer.byteLength(text, 'utf8')
}

function truncateText(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text
}

/** Truncate one string so its UTF-8 encoding fits within `maxBytes`, keeping a visible ellipsis. */
function truncateUtf8(text: string, maxBytes: number): string {
  if (maxBytes <= 0) return ''
  if (utf8Bytes(text) <= maxBytes) return text
  const ellipsis = '…'
  const ellipsisBytes = utf8Bytes(ellipsis)
  if (ellipsisBytes > maxBytes) return ''
  if (ellipsisBytes === maxBytes) return ellipsis
  const budget = maxBytes - ellipsisBytes
  let used = 0
  let cut = ''
  for (const ch of text) {
    const size = utf8Bytes(ch)
    if (used + size > budget) break
    cut += ch
    used += size
  }
  return `${cut}${ellipsis}`
}

function isVisibleTo(post: SwarmBoardPost, viewer: string | undefined): boolean {
  if (viewer === undefined || post.to === undefined) return true
  return post.to === viewer || post.from === viewer
}

function isMentionFor(post: SwarmBoardPost, viewer: string | undefined): boolean {
  return viewer !== undefined && post.from !== viewer && post.to === undefined && mentionsMember(post.text, viewer)
}

function isPriorityFor(post: SwarmBoardPost, viewer: string | undefined): boolean {
  if (viewer === undefined) return false
  return (post.to === viewer && post.from !== viewer) || isMentionFor(post, viewer)
}

/** Aggregate the given posts by member and kind under the configured aggregate byte budget. */
function aggregateBroadcast(entries: readonly SwarmBoardPost[], digestEntryChars: number, maxBytes: number, priority: boolean): string[] {
  const groups = new Map<string, { count: number; first: string; last: string }>()
  for (const entry of entries) {
    const key = `${entry.from} · ${entry.kind}`
    const summary = truncateText(entry.text.replace(/\s+/g, ' '), digestEntryChars)
    const group = groups.get(key)
    if (group === undefined) {
      groups.set(key, { count: 1, first: summary, last: summary })
    } else {
      group.count += 1
      group.last = summary
    }
  }
  if (groups.size === 0) return []
  const prefix = priority ? '[priority] ' : ''
  const lines: string[] = []
  let used = 0
  const groupEntries = [...groups.entries()]
  for (const [index, [key, group]] of groupEntries.entries()) {
    const line = group.count > 1
      ? `${prefix}${key} ×${group.count} (first: "${group.first}" last: "${group.last}")`
      : `${prefix}${key}: "${group.first}"`
    const remainingGroups = groupEntries.length - index - 1
    const omitLine = remainingGroups > 0 ? `…(${remainingGroups} more groups)` : ''
    const sep = lines.length > 0 ? 1 : 0
    const omitReserve = omitLine.length > 0 ? 1 + utf8Bytes(omitLine) : 0
    const lineBytes = utf8Bytes(line)
    if (used + sep + lineBytes <= maxBytes) {
      lines.push(line)
      used += sep + lineBytes
      continue
    }
    const available = maxBytes - used - sep - omitReserve
    if (available > 0) {
      const truncated = truncateUtf8(line, available)
      if (truncated.length > 0) {
        lines.push(truncated)
        used += sep + utf8Bytes(truncated)
      }
    } else if (lines.length === 0) {
      const truncated = truncateUtf8(line, maxBytes)
      if (truncated.length > 0) {
        lines.push(truncated)
        used += utf8Bytes(truncated)
      }
      break
    }
    const tailSep = lines.length > 0 ? 1 : 0
    if (omitLine.length > 0 && used + tailSep + utf8Bytes(omitLine) <= maxBytes) lines.push(omitLine)
    break
  }
  return lines
}

/** Render one roster entry in the read header. */
function memberLine(member: SwarmMemberRecord): string {
  const tags = [member.preset, member.role, `${member.provider}/${member.model}`].filter((part): part is string => part !== undefined && part.length > 0).join('/')
  return `${member.name}${tags.length > 0 ? ` (${tags})` : ''} [${member.status}]`
}

/** Keep as many roster entries as fit in the read budget, marking how many were omitted. */
function boundMembers(members: readonly SwarmMemberRecord[], byteBudget: number): { members: SwarmMemberRecord[]; omitted: number } {
  if (members.length === 0) return { members: [], omitted: 0 }
  const fitted: SwarmMemberRecord[] = []
  for (const member of members) {
    const candidate = [...fitted, member]
    const remaining = members.length - candidate.length
    const note = remaining > 0 ? `; …(+${remaining} more)` : ''
    const text = `Members: ${candidate.map(memberLine).join('; ')}${note}`
    if (utf8Bytes(text) > byteBudget) break
    fitted.push(member)
  }
  return { members: fitted, omitted: members.length - fitted.length }
}

/**
 * Derive the visible board window from one durable record within the configured total byte budget.
 * @param record - durable board state.
 * @param options - viewer, filters, and incremental offset.
 * @param config - resolved board limits.
 * @returns visible entries, priority entries, aggregated old broadcasts, roster, and offsets.
 */
export function readBoardState(record: SwarmBoardRecord, options: BoardReadOptions, config: ResolvedConfig): BoardReadResult {
  const total = record.posts.length
  const since = options.since !== undefined && Number.isInteger(options.since) && options.since > 0
    ? Math.min(options.since, total)
    : 0
  const viewer = options.viewer
  const filtered = record.posts.slice(since).filter((post) => {
    if (!isVisibleTo(post, viewer)) return false
    if (options.kind !== undefined && post.kind !== options.kind) return false
    if (options.from !== undefined && post.from !== options.from) return false
    if (options.to !== undefined && post.to !== options.to) return false
    if (options.mine === true && viewer !== undefined && post.from !== viewer && post.to !== viewer) return false
    return true
  })
  let entries = filtered
  let priority: SwarmBoardPost[] = []
  let aggregated: string[] = []
  if (filtered.length > config.boardAggregateThreshold) {
    const oldSegment = filtered.slice(0, filtered.length - config.boardRecentPosts)
    entries = filtered.slice(filtered.length - config.boardRecentPosts)
    const priorityPosts = oldSegment.filter(post => isPriorityFor(post, viewer))
    priority = config.boardPriorityPosts === 0 ? [] : priorityPosts.slice(-config.boardPriorityPosts)
    const shownPriority = new Set(priority.map(post => post.id))
    const olderPriority = priorityPosts.filter(post => !shownPriority.has(post.id))
    const broadcasts = oldSegment.filter(post => post.to === undefined && !isMentionFor(post, viewer))
    if (olderPriority.length > 0) {
      const priorityBudget = Math.max(1, Math.floor(config.boardAggregateBytes / 2))
      const priorityLines = aggregateBroadcast(olderPriority, config.digestEntryChars, priorityBudget, true)
      const priorityBytes = priorityLines.reduce((sum, line) => sum + utf8Bytes(line) + 1, 0)
      const broadcastBudget = Math.max(0, config.boardAggregateBytes - priorityBytes)
      aggregated = [
        ...aggregateBroadcast(broadcasts, config.digestEntryChars, broadcastBudget, false),
        ...priorityLines,
      ]
    } else {
      aggregated = aggregateBroadcast(broadcasts, config.digestEntryChars, config.boardAggregateBytes, false)
    }
  }
  const offset = record.posts.at(-1)?.seq ?? 0
  const buildResult = (candidateEntries: readonly SwarmBoardPost[], candidatePriority: readonly SwarmBoardPost[], candidateAggregated: readonly string[], candidateMembers: SwarmBoardRecord['members']): BoardReadResult => ({
    entries: candidateEntries,
    priority: candidatePriority,
    aggregated: candidateAggregated,
    members: candidateMembers,
    offset,
    total,
  })
  const fits = (result: BoardReadResult): boolean => utf8Bytes(formatBoardRead(result)) <= config.boardMaxBytes
  let candidate = buildResult(entries, priority, aggregated, record.members)
  while (!fits(candidate)) {
    if (candidate.members.length > 0) {
      const withoutMembers = buildResult(candidate.entries, candidate.priority, candidate.aggregated, [])
      const budget = config.boardMaxBytes - utf8Bytes(formatBoardRead(withoutMembers)) - 2
      const bounded = boundMembers(candidate.members, budget)
      if (bounded.members.length > 0 && bounded.members.length < candidate.members.length) {
        candidate = buildResult(candidate.entries, candidate.priority, candidate.aggregated, bounded.members)
        continue
      }
      candidate = buildResult(candidate.entries, candidate.priority, candidate.aggregated, [])
      continue
    }
    if (candidate.entries.length > 1) {
      candidate = buildResult(candidate.entries.slice(1), candidate.priority, candidate.aggregated, candidate.members)
      continue
    }
    if (candidate.entries.length === 1) {
      const entry = candidate.entries[0]!
      const emptyOverhead = utf8Bytes(formatBoardRead(buildResult([{ ...entry, text: '' }], candidate.priority, candidate.aggregated, candidate.members)))
      const available = config.boardMaxBytes - emptyOverhead
      if (available > 0) {
        const text = truncateUtf8(entry.text, available)
        const next = buildResult([{ ...entry, text }], candidate.priority, candidate.aggregated, candidate.members)
        if (fits(next)) { candidate = next; continue }
      }
      candidate = buildResult([], candidate.priority, candidate.aggregated, candidate.members)
      continue
    }
    if (candidate.priority.length > 1) {
      candidate = buildResult(candidate.entries, candidate.priority.slice(1), candidate.aggregated, candidate.members)
      continue
    }
    if (candidate.priority.length === 1) {
      const entry = candidate.priority[0]!
      const emptyOverhead = utf8Bytes(formatBoardRead(buildResult(candidate.entries, [{ ...entry, text: '' }], candidate.aggregated, candidate.members)))
      const available = config.boardMaxBytes - emptyOverhead
      if (available > 0) {
        const text = truncateUtf8(entry.text, available)
        const next = buildResult(candidate.entries, [{ ...entry, text }], candidate.aggregated, candidate.members)
        if (fits(next)) { candidate = next; continue }
      }
      candidate = buildResult(candidate.entries, [], candidate.aggregated, candidate.members)
      continue
    }
    if (candidate.aggregated.length > 1) {
      candidate = buildResult(candidate.entries, candidate.priority, candidate.aggregated.slice(1), candidate.members)
      continue
    }
    if (candidate.aggregated.length === 1) {
      const line = candidate.aggregated[0]!
      const next = buildResult(candidate.entries, candidate.priority, [], candidate.members)
      if (fits(next)) { candidate = next; continue }
      const truncated = truncateUtf8(line, Math.max(1, config.boardMaxBytes / 4))
      const fit = buildResult(candidate.entries, candidate.priority, [truncated], candidate.members)
      if (fits(fit)) { candidate = fit; continue }
      candidate = buildResult(candidate.entries, candidate.priority, [], candidate.members)
      continue
    }
    break
  }
  if (!fits(candidate)) {
    const empty = buildResult([], [], [], [])
    if (fits(empty)) return empty
    return buildResult([], [], [], [])
  }
  return candidate
}

/**
 * Build the broadcast-only board digest delivered to the orchestrator within the total digest byte budget.
 * @param record - durable board state.
 * @param config - resolved digest limits.
 * @returns the bounded digest, or undefined when the board has no broadcast posts.
 */
export function digestBoardState(record: SwarmBoardRecord, config: ResolvedConfig): string | undefined {
  const broadcasts = record.posts.filter(post => post.to === undefined)
  if (broadcasts.length === 0) return undefined
  const byKind = new Map<string, number>()
  const byMember = new Map<string, number>()
  for (const post of broadcasts) {
    byKind.set(post.kind, (byKind.get(post.kind) ?? 0) + 1)
    byMember.set(post.from, (byMember.get(post.from) ?? 0) + 1)
  }
  const kindCounts = [...byKind.entries()].map(([kind, count]) => `${kind}=${count}`).join(', ')
  const memberCounts = [...byMember.entries()].map(([from, count]) => `${from}=${count}`).join(', ')
  const header = `Board: ${record.id} (${broadcasts.length} broadcast posts; by kind: ${kindCounts}; member posts: ${memberCounts})`
  if (utf8Bytes(header) > config.boardDigestBytes) return truncateUtf8(header, config.boardDigestBytes)
  const lines: string[] = [header]
  let bytes = utf8Bytes(header)
  const appendSection = (title: string, items: readonly string[]): void => {
    if (items.length === 0) return
    const selected: string[] = []
    for (const item of items) {
      const candidate = `${title}:\n${[...selected, item].join('\n')}`
      if (bytes + 1 + utf8Bytes(candidate) > config.boardDigestBytes) break
      selected.push(item)
    }
    if (selected.length > 0) {
      const section = `${title}:\n${selected.join('\n')}`
      const omitted = items.length - selected.length
      const note = omitted > 0 ? `…(${omitted} more)` : ''
      const withNote = note.length > 0 && bytes + 1 + utf8Bytes(section) + 1 + utf8Bytes(note) <= config.boardDigestBytes
        ? `${section}\n${note}`
        : section
      lines.push(withNote)
      bytes += 1 + utf8Bytes(withNote)
      return
    }
    const note = `…(${items.length} omitted)`
    if (bytes + 1 + utf8Bytes(note) <= config.boardDigestBytes) {
      lines.push(note)
      bytes += 1 + utf8Bytes(note)
    }
  }
  const pinnedItems = (kind: SwarmBoardKind): string[] => config.boardDigestPinned === 0
    ? []
    : broadcasts.filter(post => post.kind === kind).slice(-config.boardDigestPinned).map(post => `- [${post.from}] ${truncateText(post.text, config.digestEntryChars)}`)
  appendSection('Decisions', pinnedItems('decision'))
  appendSection('Blockers', pinnedItems('blocker'))
  const tail = config.boardDigestTail === 0
    ? []
    : broadcasts.slice(-config.boardDigestTail).map(post => `- [${post.from}] ${truncateText(post.text, config.digestEntryChars)}`)
  appendSection('Last broadcasts', tail)
  const joined = lines.join('\n')
  return utf8Bytes(joined) <= config.boardDigestBytes ? joined : truncateUtf8(joined, config.boardDigestBytes)
}

/**
 * Select raw posts after an offset that wake one waiting member.
 * @param record - durable board state.
 * @param options - viewer and wait selector.
 * @returns matching posts from other members; terminal state is checked by the caller.
 */
export function findWaitHits(record: SwarmBoardRecord, options: BoardWaitOptions): SwarmBoardPost[] {
  const since = options.since !== undefined && Number.isInteger(options.since) && options.since > 0
    ? Math.min(options.since, record.posts.length)
    : 0
  const mode = options.from !== undefined ? 'from' : options.any === true ? 'any' : 'toMe'
  return record.posts.filter((post) => {
    if (post.seq <= since) return false
    if (post.from === options.viewer) return false
    if (!isVisibleTo(post, options.viewer)) return false
    if (mode === 'from') return post.from === options.from
    if (mode === 'any') return true
    return post.to === options.viewer || isMentionFor(post, options.viewer)
  })
}

/**
 * Bound wait hits by count and total UTF-8 byte budget.
 * @param hits - matching posts in board order.
 * @param config - resolved wait limits.
 * @param offset - offset value included in the rendered wait footer.
 * @returns retained entries and an optional truncation note.
 */
export function selectWaitHits(hits: readonly SwarmBoardPost[], config: ResolvedConfig, offset: number): { entries: SwarmBoardPost[]; note?: string } {
  if (hits.length === 0) return { entries: [] }
  const countCapped = hits.length > config.boardWaitPosts ? hits.slice(-config.boardWaitPosts) : hits
  const fits = (entries: readonly SwarmBoardPost[], note: string | undefined): boolean => {
    const text = formatBoardWait({ outcome: 'hit', entries, offset, ...(note === undefined ? {} : { note }) })
    return utf8Bytes(text) <= config.boardWaitMaxBytes
  }
  const omittedNote = (shown: number): string => `showing ${shown} of ${hits.length} matching posts`
  const entries: SwarmBoardPost[] = []
  for (let index = countCapped.length - 1; index >= 0; index -= 1) {
    const candidate = [countCapped[index]!, ...entries]
    const omitted = hits.length - candidate.length
    const note = omitted > 0 ? omittedNote(candidate.length) : undefined
    if (!fits(candidate, note)) break
    entries.unshift(countCapped[index]!)
  }
  const omitted = hits.length - entries.length
  if (omitted > 0) {
    const note = omittedNote(entries.length)
    if (fits(entries, note)) return { entries, note }
    if (entries.length === 0) {
      const latest = countCapped[countCapped.length - 1]!
      const singleNote = hits.length > 1 ? omittedNote(1) : undefined
      const empty: SwarmBoardPost = { ...latest, text: '' }
      const overhead = utf8Bytes(formatBoardWait({ outcome: 'hit', entries: [empty], offset, ...(singleNote === undefined ? {} : { note: singleNote }) }))
      const available = config.boardWaitMaxBytes - overhead
      if (available > 0) {
        const truncated: SwarmBoardPost = { ...latest, text: truncateUtf8(latest.text, available) }
        if (fits([truncated], singleNote)) return { entries: [truncated], ...(singleNote === undefined ? {} : { note: singleNote }) }
      }
    }
    const exhausted = `showing 0 of ${hits.length} matching posts: wait budget ${config.boardWaitMaxBytes} bytes`
    return { entries: [], note: exhausted }
  }
  return { entries }
}

/**
 * Bound a non-hit wait result so its rendered note stays within the wait budget.
 * @param result - timeout or terminal wait result.
 * @param config - resolved wait limits.
 * @returns the result with its note clipped to the byte budget.
 */
export function boundWaitResult(result: BoardWaitResult, config: ResolvedConfig): BoardWaitResult {
  const render = (note: string): string => formatBoardWait({ outcome: result.outcome, entries: result.entries, offset: result.offset, ...(note.length === 0 ? {} : { note }) })
  if (utf8Bytes(render(result.note ?? '')) <= config.boardWaitMaxBytes) return result
  const overhead = utf8Bytes(render(''))
  const available = config.boardWaitMaxBytes - overhead
  const note = available > 0 ? truncateUtf8(result.note ?? '', available) : ''
  return { ...result, ...(note.length === 0 ? {} : { note }) }
}
