/** Durable board service over the storage domain, with wait notifications. @module @snnh/dsh-better-swarm/board */
import type { ResolvedConfig } from './config.ts'
import { SwarmError } from './error.ts'
import { boundWaitResult, digestBoardState, findWaitHits, readBoardState, selectWaitHits } from './board-logic.ts'
import type { BoardReadOptions, BoardWaitOptions, BoardWaitResult } from './board-logic.ts'
import type { BoardReadResult } from './board-format.ts'
import type { SwarmAuditEntry, SwarmAuditEvent, SwarmAuditKind, SwarmBoardDomain, SwarmBoardKind, SwarmBoardPost, SwarmBoardRecord, SwarmPostPriority } from './board-types.ts'
import type { SwarmBoardObserver } from './projection.ts'
import { HarnessError } from '@deepseek-ai/dsh-error'
import { DomainError } from '@deepseek-ai/dsh-storage-domain'
import { ToolArgsError } from '@deepseek-ai/dsh-tools'

/** New post fields accepted by the board service. */
export interface BoardPostInput {
  readonly text: string
  readonly kind: SwarmBoardKind
  readonly to?: string
  readonly priority: SwarmPostPriority
  readonly replyTo?: string
}

/** Details of one committed post. */
export interface BoardPostReceipt {
  readonly id: string
  readonly seq: number
  readonly ts: string
  readonly truncated: boolean
  readonly post: SwarmBoardPost
}

function truncateText(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text
}

function nextAuditEntry(audit: readonly SwarmAuditEntry[] | undefined, kind: SwarmAuditKind, event: SwarmAuditEvent, member: string | undefined, reason: string | undefined, at: number): SwarmAuditEntry {
  const entries = audit ?? []
  const seq = entries.length + 1
  return {
    id: `a_${seq}`,
    seq,
    ts: new Date(at).toISOString(),
    kind,
    event,
    ...(member === undefined ? {} : { member }),
    ...(reason === undefined ? {} : { reason }),
  }
}

function classifyBoardError(error: unknown, action: 'read' | 'write'): HarnessError {
  if (error instanceof HarnessError) return error
  const detail = error instanceof Error ? error.message : String(error)
  if (error instanceof Error && error.name === 'StorageError') {
    const code: unknown = Reflect.get(error, 'code')
    if (code === 'unknown-state') {
      return new SwarmError('SWARM_BOARD_QUARANTINED', `swarm: board storage is quarantined after an unknown backend state while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error })
    }
    if (code === 'closed') {
      return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: board storage is closed while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error })
    }
  }
  if (error instanceof DomainError) {
    if (error.code === 'closed') {
      return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: board domain is closed while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error })
    }
    if (error.code === 'missing-key' && action === 'write') {
      return new SwarmError('SWARM_BOARD_NOT_FOUND', `swarm board is not available: ${detail}`, { cause: error })
    }
    if (error.code === 'invalid-record' || error.code === 'facet-unsupported') {
      return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: board storage is unavailable while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error })
    }
  }
  if (action === 'write') {
    return new SwarmError('SWARM_BOARD_WRITE_FAILED', `swarm: could not persist the discussion board: ${detail}`, { cause: error })
  }
  return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: could not read the discussion board: ${detail}`, { cause: error })
}

/** Durable board operations with an in-process change notification for waits. */
export class SwarmBoardService {
  private readonly boards
  private readonly waiters = new Set<() => void>()

  /**
   * @param domain - open board storage domain.
   * @param config - resolved board limits.
   */
  constructor(domain: SwarmBoardDomain, private readonly config: ResolvedConfig, private readonly observer?: SwarmBoardObserver) {
    this.boards = domain.table('boards')
  }

  private async write<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation()
    } catch (error) {
      throw classifyBoardError(error, 'write')
    }
  }

  private notify(): void {
    for (const listener of [...this.waiters]) listener()
  }

  /** Persist a new board before any member starts. */
  async createBoard(record: SwarmBoardRecord): Promise<SwarmBoardRecord> {
    const roster = nextAuditEntry(record.audit, 'roster', 'roster', undefined, undefined, record.createdAt)
    const stored: SwarmBoardRecord = { ...record, audit: [...(record.audit ?? []), roster] }
    await this.write(() => this.boards.put(record.id, stored))
    return stored
  }

  /** Read one board, or undefined when it is not stored. */
  getBoard(id: string): SwarmBoardRecord | undefined {
    try {
      return this.boards.get(id)
    } catch (error) {
      throw classifyBoardError(error, 'read')
    }
  }

  /** Read one board or fail with `SWARM_BOARD_NOT_FOUND`. */
  requireBoard(id: string): SwarmBoardRecord {
    const board = this.getBoard(id)
    if (board === undefined) {
      throw new SwarmError('SWARM_BOARD_NOT_FOUND', `swarm board "${id}" is not available`)
    }
    return board
  }

  /** Append one validated member post. */
  async appendPost(swarmId: string, from: string, input: BoardPostInput): Promise<BoardPostReceipt> {
    let receipt: BoardPostReceipt | undefined
    let appended: SwarmBoardPost | undefined
    await this.write(() => this.boards.update(swarmId, (current) => {
      if (!current.members.some(member => member.name === from)) {
        throw new ToolArgsError([`swarm member "${from}" is not on board "${swarmId}"`])
      }
      const truncated = input.text.length > this.config.maxPostChars
      const seq = current.posts.length + 1
      const ts = new Date().toISOString()
      const post: SwarmBoardPost = {
        id: `p_${seq}`,
        seq,
        ts,
        from,
        text: truncated ? truncateText(input.text, this.config.maxPostChars) : input.text,
        kind: input.kind,
        priority: input.priority,
        ...(input.to === undefined ? {} : { to: input.to }),
        ...(input.replyTo === undefined ? {} : { replyTo: input.replyTo }),
      }
      appended = post
      receipt = { id: post.id, seq, ts, truncated, post }
      return { ...current, posts: [...current.posts, post] }
    }))
    if (receipt === undefined || appended === undefined) {
      throw new SwarmError('SWARM_BOARD_WRITE_FAILED', `swarm: board "${swarmId}" update produced no receipt`)
    }
    this.notify()
    this.observer?.postAdded?.(swarmId, appended)
    return receipt
  }

  /** Mark a queued member started. */
  async markMemberStarted(swarmId: string, name: string, at: number): Promise<void> {
    let changed = false
    let audit: SwarmAuditEntry | undefined
    await this.write(() => this.boards.update(swarmId, (current) => {
      const members = current.members.map((member) => {
        if (member.name !== name) return member
        changed = true
        return { ...member, status: 'started' as const, startedAt: at }
      })
      if (!changed) return current
      audit = nextAuditEntry(current.audit, 'lifecycle', 'started', name, undefined, at)
      return { ...current, members, audit: [...(current.audit ?? []), audit] }
    }))
    if (changed) {
      this.notify()
      this.observer?.memberStarted?.(swarmId, name, at)
      if (audit !== undefined) this.observer?.auditAdded?.(swarmId, audit)
    }
  }

  /** Mark a running member terminal. */
  async markMemberEnded(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string, progress?: { readonly turns?: number; readonly toolsUsed?: number }): Promise<void> {
    let changed = false
    let audit: SwarmAuditEntry | undefined
    const storedReason = reason === undefined || reason.length === 0 ? undefined : truncateText(reason, this.config.maxPostChars)
    await this.write(() => this.boards.update(swarmId, (current) => {
      const members = current.members.map((member) => {
        if (member.name !== name) return member
        changed = true
        const { reason: _previousReason, ...withoutReason } = member
        return {
          ...withoutReason,
          status,
          endedAt: at,
          ...(storedReason === undefined ? {} : { reason: storedReason }),
          ...(progress?.turns === undefined ? {} : { turns: progress.turns }),
          ...(progress?.toolsUsed === undefined ? {} : { toolsUsed: progress.toolsUsed }),
        }
      })
      if (!changed) return current
      audit = nextAuditEntry(current.audit, 'lifecycle', status, name, storedReason, at)
      return { ...current, members, audit: [...(current.audit ?? []), audit] }
    }))
    if (changed) {
      this.notify()
      this.observer?.memberEnded?.(swarmId, name, status, at, storedReason, progress)
      if (audit !== undefined) this.observer?.auditAdded?.(swarmId, audit)
    }
  }

  /** Persist monotonic per-member progress (model steps and tools used). */
  async updateMemberProgress(swarmId: string, name: string, progress: { readonly turns: number; readonly toolsUsed: number }, at: number): Promise<void> {
    let changed = false
    let next: { turns: number; toolsUsed: number } | undefined
    await this.write(() => this.boards.update(swarmId, (current) => {
      const members = current.members.map((member) => {
        if (member.name !== name) return member
        const turns = Math.max(member.turns ?? 0, progress.turns)
        const toolsUsed = Math.max(member.toolsUsed ?? 0, progress.toolsUsed)
        if (turns === member.turns && toolsUsed === member.toolsUsed) return member
        changed = true
        next = { turns, toolsUsed }
        return { ...member, turns, toolsUsed }
      })
      return changed ? { ...current, members } : current
    }))
    if (changed && next !== undefined) this.observer?.memberProgress?.(swarmId, name, next.turns, next.toolsUsed, at)
  }

  /** Mark every still-queued member aborted so waiters observe a terminal roster. */
  async abortQueuedMembers(swarmId: string, at: number, reason: string): Promise<void> {
    let changed = false
    const names: string[] = []
    const audits: SwarmAuditEntry[] = []
    const storedReason = truncateText(reason, this.config.maxPostChars)
    await this.write(() => this.boards.update(swarmId, (current) => {
      let audit = current.audit ?? []
      const members = current.members.map((member) => {
        if (member.status !== 'queued') return member
        changed = true
        names.push(member.name)
        const entry = nextAuditEntry(audit, 'lifecycle', 'aborted', member.name, storedReason, at)
        audit = [...audit, entry]
        audits.push(entry)
        return { ...member, status: 'aborted' as const, endedAt: at, reason: storedReason }
      })
      return changed ? { ...current, members, audit } : current
    }))
    if (changed) {
      this.notify()
      this.observer?.queuedAborted?.(swarmId, names, at, storedReason)
      for (const entry of audits) this.observer?.auditAdded?.(swarmId, entry)
    }
  }

  /** Read the current visible board for one viewer or for the orchestrator digest. */
  read(swarmId: string, options: BoardReadOptions = {}): BoardReadResult {
    return readBoardState(this.requireBoard(swarmId), options, this.config)
  }

  /** Build the broadcast-only digest returned with the spawn result. */
  digest(swarmId: string): string | undefined {
    return digestBoardState(this.requireBoard(swarmId), this.config)
  }

  /** Wait for the next board mutation, timeout, or cancellation. */
  waitForChange(signal: AbortSignal, timeoutMs: number): Promise<'changed' | 'timeout' | 'aborted'> {
    if (signal.aborted) return Promise.resolve('aborted')
    return new Promise((resolve) => {
      let settled = false
      const cleanup = (): void => {
        clearTimeout(timer)
        this.waiters.delete(onChange)
        signal.removeEventListener('abort', onAbort)
      }
      const finish = (outcome: 'changed' | 'timeout' | 'aborted'): void => {
        if (settled) return
        settled = true
        cleanup()
        resolve(outcome)
      }
      const onChange = (): void => finish('changed')
      const onAbort = (): void => finish('aborted')
      const timer = setTimeout(() => finish('timeout'), Math.max(0, timeoutMs))
      this.waiters.add(onChange)
      signal.addEventListener('abort', onAbort, { once: true })
    })
  }

  /**
   * Wait until a matching post, timeout, cancellation, or a watched member terminal state.
   * @param swarmId - board id.
   * @param options - viewer, wait selector, offset, and timeout.
   * @param signal - cancellation.
   * @returns the wait outcome with matching posts and the latest board offset.
   */
  async wait(swarmId: string, options: BoardWaitOptions, signal: AbortSignal): Promise<BoardWaitResult> {
    const requested = options.timeoutSeconds ?? this.config.defaultWaitTimeoutSeconds
    const effective = Math.min(requested, this.config.maxWaitTimeoutSeconds)
    const deadline = Date.now() + effective * 1000
    const initial = this.requireBoard(swarmId)
    let offset = options.since === undefined
      ? initial.posts.length
      : Math.min(Math.max(0, options.since), initial.posts.length)
    for (;;) {
      signal.throwIfAborted()
      const board = this.requireBoard(swarmId)
      const hits = findWaitHits(board, { ...options, since: offset })
      if (hits.length > 0) {
        const selected = selectWaitHits(hits, this.config, board.posts.length)
        return {
          outcome: 'hit',
          entries: selected.entries,
          offset: board.posts.length,
          ...(selected.note === undefined ? {} : { note: selected.note }),
        }
      }
      if (options.from !== undefined) {
        const target = board.members.find(member => member.name === options.from)
        if (target !== undefined && (target.status === 'completed' || target.status === 'failed' || target.status === 'aborted')) {
          return boundWaitResult({
            outcome: 'terminal',
            entries: [],
            offset: board.posts.length,
            note: `${target.name} ${target.status}${target.reason === undefined ? '' : `: ${target.reason}`} (no new posts)`,
          }, this.config)
        }
      }
      offset = board.posts.length
      const remaining = deadline - Date.now()
      if (remaining <= 0) {
        return boundWaitResult({ outcome: 'timeout', entries: [], offset: board.posts.length, note: `timeout after ${effective}s` }, this.config)
      }
      const change = await this.waitForChange(signal, remaining)
      if (change === 'aborted') signal.throwIfAborted()
    }
  }
}
