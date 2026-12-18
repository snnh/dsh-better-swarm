/** Durable board service over the storage domain, with wait notifications. @module @snnh/dsh-swarm/board */
import type { ResolvedConfig } from './config.ts'
import { SwarmError } from './error.ts'
import { digestBoardState, findWaitHits, readBoardState } from './board-logic.ts'
import type { BoardReadOptions, BoardWaitOptions, BoardWaitResult } from './board-logic.ts'
import type { BoardReadResult } from './board-format.ts'
import type { SwarmBoardDomain, SwarmBoardKind, SwarmBoardPost, SwarmBoardRecord, SwarmPostPriority } from './board-types.ts'
import type { SwarmBoardObserver } from './projection.ts'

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
      if (error instanceof SwarmError) throw error
      const detail = error instanceof Error ? error.message : String(error)
      throw new SwarmError('SWARM_BOARD_WRITE_FAILED', `swarm: could not persist the discussion board: ${detail}`, { cause: error })
    }
  }

  private notify(): void {
    for (const listener of [...this.waiters]) listener()
  }

  /** Persist a new board before any member starts. */
  async createBoard(record: SwarmBoardRecord): Promise<void> {
    await this.write(() => this.boards.put(record.id, record))
  }

  /** Read one board, or undefined when it is not stored. */
  getBoard(id: string): SwarmBoardRecord | undefined {
    return this.boards.get(id)
  }

  /** Read one board or fail with `SWARM_BOARD_NOT_FOUND`. */
  requireBoard(id: string): SwarmBoardRecord {
    const board = this.boards.get(id)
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
        throw new SwarmError('SWARM_BOARD_NOT_FOUND', `swarm member "${from}" is not on board "${swarmId}"`)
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
    await this.write(() => this.boards.update(swarmId, (current) => {
      const members = current.members.map((member) => {
        if (member.name !== name) return member
        changed = true
        return { ...member, status: 'started' as const, startedAt: at }
      })
      return changed ? { ...current, members } : current
    }))
    if (changed) this.notify()
    if (changed) this.observer?.memberStarted?.(swarmId, name, at)
  }

  /** Mark a running member terminal. */
  async markMemberEnded(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string): Promise<void> {
    let changed = false
    const storedReason = reason === undefined || reason.length === 0 ? undefined : truncateText(reason, this.config.maxPostChars)
    await this.write(() => this.boards.update(swarmId, (current) => {
      const members = current.members.map((member) => {
        if (member.name !== name) return member
        changed = true
        return {
          ...member,
          status,
          endedAt: at,
          ...(storedReason === undefined ? {} : { reason: storedReason }),
        }
      })
      return changed ? { ...current, members } : current
    }))
    if (changed) {
      this.notify()
      this.observer?.memberEnded?.(swarmId, name, status, at, storedReason)
    }
  }

  /** Mark every still-queued member aborted so waiters observe a terminal roster. */
  async abortQueuedMembers(swarmId: string, at: number, reason: string): Promise<void> {
    let changed = false
    const names: string[] = []
    const storedReason = truncateText(reason, this.config.maxPostChars)
    await this.write(() => this.boards.update(swarmId, (current) => {
      const members = current.members.map((member) => {
        if (member.status !== 'queued') return member
        changed = true
        names.push(member.name)
        return { ...member, status: 'aborted' as const, endedAt: at, reason: storedReason }
      })
      return changed ? { ...current, members } : current
    }))
    if (changed) {
      this.notify()
      this.observer?.queuedAborted?.(swarmId, names, at, storedReason)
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
        const selected = hits.length > this.config.boardRecentPosts
          ? hits.slice(-this.config.boardRecentPosts)
          : hits
        return {
          outcome: 'hit',
          entries: selected,
          offset: board.posts.length,
          ...(hits.length > selected.length ? { note: `showing latest ${selected.length} of ${hits.length} matching posts` } : {}),
        }
      }
      if (options.from !== undefined) {
        const target = board.members.find(member => member.name === options.from)
        if (target !== undefined && (target.status === 'completed' || target.status === 'failed' || target.status === 'aborted')) {
          return {
            outcome: 'terminal',
            entries: [],
            offset: board.posts.length,
            note: `${target.name} ${target.status}${target.reason === undefined ? '' : `: ${target.reason}`} (no new posts)`,
          }
        }
      }
      offset = board.posts.length
      const remaining = deadline - Date.now()
      if (remaining <= 0) {
        return { outcome: 'timeout', entries: [], offset: board.posts.length, note: `timeout after ${effective}s` }
      }
      const change = await this.waitForChange(signal, remaining)
      if (change === 'aborted') signal.throwIfAborted()
    }
  }
}
