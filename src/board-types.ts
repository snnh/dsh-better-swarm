/** Durable board records and storage domain declaration. @module @snnh/dsh-swarm/board-types */
import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain } from '@deepseek-ai/dsh-storage-domain'

/** Collaboration kinds a member can attach to a board post. */
export const SWARM_BOARD_KINDS = ['finding', 'question', 'request', 'blocker', 'progress', 'decision'] as const
/** Collaboration kind of one board post. */
export type SwarmBoardKind = (typeof SWARM_BOARD_KINDS)[number]
/** Member lifecycle state persisted with the board roster. */
export const SWARM_MEMBER_STATUSES = ['queued', 'started', 'completed', 'failed', 'aborted'] as const
/** Lifecycle state of one swarm member. */
export type SwarmMemberStatus = (typeof SWARM_MEMBER_STATUSES)[number]
/** Post priority; high posts are marked in rendered output. */
export const SWARM_POST_PRIORITIES = ['normal', 'high'] as const
/** Priority of one board post. */
export type SwarmPostPriority = (typeof SWARM_POST_PRIORITIES)[number]

/** Check whether a string names a declared collaboration kind. */
export function isSwarmBoardKind(value: string): value is SwarmBoardKind {
  return (SWARM_BOARD_KINDS as readonly string[]).includes(value)
}

const memberSchema = z.object({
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

/** One roster entry and its durable lifecycle state. */
export type SwarmMemberRecord = z.infer<typeof memberSchema>

const postSchema = z.object({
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

/** One durable post on a swarm board. */
export type SwarmBoardPost = z.infer<typeof postSchema>

const boardSchema = z.object({
  id: z.string().min(1),
  parentSessionId: z.string().min(1),
  createdAt: z.number(),
  members: z.array(memberSchema),
  posts: z.array(postSchema),
}).strict()

/** Full durable state of one swarm board. */
export type SwarmBoardRecord = z.infer<typeof boardSchema>

/** Storage domain holding swarm board records by swarm id. */
export const swarmBoardDomain = defineDomain({
  name: 'swarm_board',
  version: 1,
  tables: { boards: domainTable<string, SwarmBoardRecord>(boardSchema) },
})

/** Typed handle for the open swarm board domain. */
export type SwarmBoardDomain = Domain<typeof swarmBoardDomain>
