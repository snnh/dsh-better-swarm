/** Host session projection, plugin-record writers, and recorder for Swarm UI state. @module @snnh/dsh-swarm/projection */
import { z } from 'zod'
import type { Context } from '@deepseek-ai/cordis'
import { appendPluginRecord, pluginRecordOf } from '@deepseek-ai/dsh-session-store'
import type { Session, SessionEvent, SessionLogOffset } from '@deepseek-ai/dsh-session'
import type { PluginRecordMap } from '@deepseek-ai/dsh-session/types'
import type { ProjectionDefinition } from '@deepseek-ai/dsh-session-projection'
import { SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES } from './swarm-types.ts'
import type { SwarmMemberSnapshot, SwarmOutcome, SwarmPostSnapshot, SwarmProjectionView, SwarmSynthesisSnapshot } from './swarm-types.ts'
import type { SwarmBoardPost, SwarmMemberRecord } from './board-types.ts'
import type { SwarmSynthesisOutcome } from './spawn-types.ts'
import type { SwarmEndRecord, SwarmModeRecord, SwarmPostRecord, SwarmRosterRecord, SwarmStatusRecord } from './projection-types.ts'

const memberSnapshotSchema: z.ZodType<SwarmMemberSnapshot> = z.object({
  index: z.number().int().min(1),
  name: z.string().min(1),
  childId: z.string().min(1).exactOptional(),
  preset: z.string().min(1).exactOptional(),
  role: z.string().min(1).exactOptional(),
  provider: z.string().min(1),
  model: z.string().min(1),
  taskExcerpt: z.string(),
  status: z.enum(SWARM_MEMBER_STATUSES),
  startedAt: z.number().exactOptional(),
  endedAt: z.number().exactOptional(),
  reason: z.string().exactOptional(),
}).strict()

const postSnapshotSchema: z.ZodType<SwarmPostSnapshot> = z.object({
  id: z.string().min(1),
  seq: z.number().int().min(1),
  ts: z.string().min(1),
  from: z.string().min(1),
  text: z.string(),
  kind: z.enum(SWARM_BOARD_KINDS),
  to: z.string().min(1).exactOptional(),
  priority: z.enum(SWARM_POST_PRIORITIES),
  replyTo: z.string().min(1).exactOptional(),
}).strict()

const synthesisSnapshotSchema: z.ZodType<SwarmSynthesisSnapshot> = z.object({
  status: z.enum(['completed', 'failed']),
  report: z.string().exactOptional(),
  truncated: z.boolean().exactOptional(),
  error: z.string().exactOptional(),
  role: z.string().exactOptional(),
  provider: z.string().min(1),
  model: z.string().min(1),
}).strict()

const boardSnapshotSchema: z.ZodType<SwarmProjectionView['swarms'][number]> = z.object({
  id: z.string().min(1),
  createdAt: z.number(),
  updatedAt: z.number(),
  members: z.array(memberSnapshotSchema),
  posts: z.array(postSnapshotSchema),
  digest: z.string().exactOptional(),
  synthesis: synthesisSnapshotSchema.exactOptional(),
  endedAt: z.number().exactOptional(),
  outcome: z.enum(['completed', 'failed', 'aborted']).exactOptional(),
}).strict()

/** zod schema for the Client-visible Swarm projection. */
export const swarmProjectionViewSchema: z.ZodType<SwarmProjectionView> = z.object({
  mode: z.boolean(),
  swarms: z.array(boardSnapshotSchema),
  failure: z.string().exactOptional(),
}).strict()

const modeRecordSchema: z.ZodType<SwarmModeRecord> = z.object({ enabled: z.boolean() }).strict()
const rosterRecordSchema: z.ZodType<SwarmRosterRecord> = z.object({
  swarmId: z.string().min(1),
  createdAt: z.number(),
  members: z.array(memberSnapshotSchema),
}).strict()
const statusRecordSchema: z.ZodType<SwarmStatusRecord> = z.object({
  swarmId: z.string().min(1),
  member: z.string().min(1),
  status: z.enum(SWARM_MEMBER_STATUSES),
  at: z.number(),
  reason: z.string().exactOptional(),
}).strict()
const postRecordSchema: z.ZodType<SwarmPostRecord> = z.object({
  swarmId: z.string().min(1),
  post: postSnapshotSchema,
}).strict()
const endRecordSchema: z.ZodType<SwarmEndRecord> = z.object({
  swarmId: z.string().min(1),
  endedAt: z.number(),
  outcome: z.enum(['completed', 'failed', 'aborted']),
  digest: z.string().exactOptional(),
  synthesis: synthesisSnapshotSchema.exactOptional(),
}).strict()

/** Projection state stored for one Session. */
export interface SwarmProjectionState {
  readonly inheritedEventCount: number
  readonly mode?: boolean
  readonly swarms: readonly SwarmProjectionView['swarms'][number][]
  readonly failure?: string
}

const stateSchema: z.ZodType<SwarmProjectionState> = z.object({
  inheritedEventCount: z.number().int().nonnegative(),
  mode: z.boolean().exactOptional(),
  swarms: z.array(boardSnapshotSchema),
  failure: z.string().exactOptional(),
}).strict()

function parseRecord<T>(schema: z.ZodType<T>, data: unknown): T {
  return schema.parse(data)
}

function applySwarmRecord(state: SwarmProjectionState, event: SessionEvent): SwarmProjectionState {
  if (event.seq < state.inheritedEventCount) return state
  const record = pluginRecordOf(event)
  if (record === undefined) return state
  if (state.failure !== undefined) return state
  try {
    switch (record.type) {
      case 'plugin:swarm/mode': {
        const data = parseRecord(modeRecordSchema, record.data)
        return { ...state, mode: data.enabled }
      }
      case 'plugin:swarm/roster': {
        const data = parseRecord(rosterRecordSchema, record.data)
        if (state.swarms.some(board => board.id === data.swarmId)) return state
        const board = {
          id: data.swarmId,
          createdAt: data.createdAt,
          updatedAt: data.createdAt,
          members: data.members,
          posts: [],
        }
        return { ...state, swarms: [...state.swarms, board] }
      }
      case 'plugin:swarm/status': {
        const data = parseRecord(statusRecordSchema, record.data)
        let changed = false
        const swarms = state.swarms.map((board) => {
          if (board.id !== data.swarmId) return board
          let memberChanged = false
          const members = board.members.map((member) => {
            if (member.name !== data.member) return member
            memberChanged = true
            const terminal = data.status === 'completed' || data.status === 'failed' || data.status === 'aborted'
            return {
              ...member,
              status: data.status,
              ...(data.status === 'started' ? { startedAt: data.at } : {}),
              ...(terminal ? { endedAt: data.at } : {}),
              ...(data.reason === undefined ? {} : { reason: data.reason }),
            }
          })
          if (!memberChanged) return board
          changed = true
          return { ...board, members, updatedAt: data.at }
        })
        return changed ? { ...state, swarms } : state
      }
      case 'plugin:swarm/post': {
        const data = parseRecord(postRecordSchema, record.data)
        let changed = false
        const swarms = state.swarms.map((board) => {
          if (board.id !== data.swarmId) return board
          if (board.posts.some(post => post.id === data.post.id)) return board
          changed = true
          return { ...board, posts: [...board.posts, data.post], updatedAt: event.time }
        })
        return changed ? { ...state, swarms } : state
      }
      case 'plugin:swarm/end': {
        const data = parseRecord(endRecordSchema, record.data)
        let changed = false
        const swarms = state.swarms.map((board) => {
          if (board.id !== data.swarmId) return board
          changed = true
          return {
            ...board,
            endedAt: data.endedAt,
            updatedAt: data.endedAt,
            outcome: data.outcome,
            ...(data.digest === undefined ? {} : { digest: data.digest }),
            ...(data.synthesis === undefined ? {} : { synthesis: data.synthesis }),
          }
        })
        return changed ? { ...state, swarms } : state
      }
      default: return state
    }
  } catch (error) {
    return { ...state, failure: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * Create the Swarm projection definition for one deployment default.
 * @param defaultEnabled - effective mode when a Session has no saved selection.
 * @returns projection definition carrying the wire view used by the Client.
 */
export function createSwarmProjection(defaultEnabled: boolean): Omit<ProjectionDefinition<'swarm', SwarmProjectionState>, 'wire'> & {
  wire: NonNullable<ProjectionDefinition<'swarm', SwarmProjectionState>['wire']>
} {
  const views = new WeakMap<SwarmProjectionState, SwarmProjectionView>()
  const view = (state: SwarmProjectionState): SwarmProjectionView => {
    const cached = views.get(state)
    if (cached !== undefined) return cached
    const built: SwarmProjectionView = {
      mode: state.mode ?? defaultEnabled,
      swarms: state.swarms,
      ...(state.failure === undefined ? {} : { failure: state.failure }),
    }
    views.set(state, built)
    return built
  }
  return {
    key: 'swarm',
    stateVersion: 1,
    stateSchema,
    init: (_header, inheritedEventCount: SessionLogOffset): SwarmProjectionState => ({
      inheritedEventCount,
      swarms: [],
    }),
    apply: applySwarmRecord,
    wire: { viewSchema: swarmProjectionViewSchema, view, summary: false },
  }
}

function snapshotMember(member: SwarmMemberRecord): SwarmMemberSnapshot {
  return {
    index: member.index,
    name: member.name,
    ...(member.childId === undefined ? {} : { childId: member.childId }),
    ...(member.preset === undefined ? {} : { preset: member.preset }),
    ...(member.role === undefined ? {} : { role: member.role }),
    provider: member.provider,
    model: member.model,
    taskExcerpt: member.taskExcerpt,
    status: member.status,
    ...(member.startedAt === undefined ? {} : { startedAt: member.startedAt }),
    ...(member.endedAt === undefined ? {} : { endedAt: member.endedAt }),
    ...(member.reason === undefined ? {} : { reason: member.reason }),
  }
}

function snapshotPost(post: SwarmBoardPost): SwarmPostSnapshot {
  return {
    id: post.id,
    seq: post.seq,
    ts: post.ts,
    from: post.from,
    text: post.text,
    kind: post.kind,
    ...(post.to === undefined ? {} : { to: post.to }),
    priority: post.priority,
    ...(post.replyTo === undefined ? {} : { replyTo: post.replyTo }),
  }
}

function snapshotSynthesis(synthesis: SwarmSynthesisOutcome): SwarmSynthesisSnapshot {
  return {
    status: synthesis.status,
    ...(synthesis.report === undefined ? {} : { report: synthesis.report }),
    ...(synthesis.truncated === undefined ? {} : { truncated: synthesis.truncated }),
    ...(synthesis.error === undefined ? {} : { error: synthesis.error }),
    ...(synthesis.role === undefined ? {} : { role: synthesis.role }),
    provider: synthesis.provider,
    model: synthesis.model,
  }
}

/** Observer used by the board service to mirror durable changes into the Session projection. */
export interface SwarmBoardObserver {
  postAdded?(swarmId: string, post: SwarmBoardPost): void
  memberStarted?(swarmId: string, name: string, at: number): void
  memberEnded?(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string): void
  queuedAborted?(swarmId: string, names: readonly string[], at: number, reason: string): void
}

/** Writes best-effort plugin records that feed the Client Swarm projection. */
export class SwarmRecorder implements SwarmBoardObserver {
  private readonly sessions = new Map<string, Session>()

  /** @param ctx - plugin context used for warning logs. */
  constructor(private readonly ctx: Context) {}

  private warn(message: string, error: unknown): void {
    this.ctx.logger.warn(`${message}: ${error instanceof Error ? error.message : String(error)}`)
  }

  private write<K extends Extract<keyof PluginRecordMap, 'plugin:swarm/roster' | 'plugin:swarm/status' | 'plugin:swarm/post' | 'plugin:swarm/end'>>(
    swarmId: string,
    type: K,
    data: PluginRecordMap[K],
  ): void {
    const session = this.sessions.get(swarmId)
    if (session === undefined) return
    try {
      appendPluginRecord(session, type, data)
    } catch (error) {
      this.warn(`swarm: could not record ${type}`, error)
    }
  }

  /** Bind a live root Session for one swarm id. */
  attach(swarmId: string, session: Session): void {
    this.sessions.set(swarmId, session)
  }

  /** Write the board roster after the durable board record exists. */
  recordRoster(swarmId: string, createdAt: number, members: readonly SwarmMemberRecord[]): void {
    this.write(swarmId, 'plugin:swarm/roster', { swarmId, createdAt, members: members.map(snapshotMember) })
  }

  /** Write one member lifecycle transition. */
  private recordStatus(swarmId: string, member: string, status: SwarmMemberSnapshot['status'], at: number, reason?: string): void {
    this.write(swarmId, 'plugin:swarm/status', {
      swarmId,
      member,
      status,
      at,
      ...(reason === undefined ? {} : { reason }),
    })
  }

  /** Mirror a post that reached the durable board. */
  postAdded(swarmId: string, post: SwarmBoardPost): void {
    this.write(swarmId, 'plugin:swarm/post', { swarmId, post: snapshotPost(post) })
  }

  /** Mirror a member start transition. */
  memberStarted(swarmId: string, name: string, at: number): void {
    this.recordStatus(swarmId, name, 'started', at)
  }

  /** Mirror a member terminal transition. */
  memberEnded(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string): void {
    this.recordStatus(swarmId, name, status, at, reason)
  }

  /** Mirror queued members that never started. */
  queuedAborted(swarmId: string, names: readonly string[], at: number, reason: string): void {
    for (const name of names) {
      this.recordStatus(swarmId, name, 'aborted', at, reason)
    }
  }

  /** Write the final ending, digest, and synthesis, then release the Session binding. */
  recordEnd(swarmId: string, endedAt: number, outcome: SwarmOutcome, digest?: string, synthesis?: SwarmSynthesisOutcome): void {
    this.write(swarmId, 'plugin:swarm/end', {
      swarmId,
      endedAt,
      outcome,
      ...(digest === undefined ? {} : { digest }),
      ...(synthesis === undefined ? {} : { synthesis: snapshotSynthesis(synthesis) }),
    })
    this.sessions.delete(swarmId)
  }

  /** Release a Session binding after a failed start. */
  detach(swarmId: string): void {
    this.sessions.delete(swarmId)
  }
}
