/** Durable board records and storage domain declaration. @module @snnh/dsh-swarm/board-types */
import { z } from 'zod';
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain';
/** Collaboration kinds a member can attach to a board post. */
export const SWARM_BOARD_KINDS = ['finding', 'question', 'request', 'blocker', 'progress', 'decision'];
/** Member lifecycle state persisted with the board roster. */
export const SWARM_MEMBER_STATUSES = ['queued', 'started', 'completed', 'failed', 'aborted'];
/** Post priority; high posts are marked in rendered output. */
export const SWARM_POST_PRIORITIES = ['normal', 'high'];
/** Check whether a string names a declared collaboration kind. */
export function isSwarmBoardKind(value) {
    return SWARM_BOARD_KINDS.includes(value);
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
}).strict();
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
}).strict();
const boardSchema = z.object({
    id: z.string().min(1),
    parentSessionId: z.string().min(1),
    createdAt: z.number(),
    members: z.array(memberSchema),
    posts: z.array(postSchema),
}).strict();
/** Storage domain holding swarm board records by swarm id. */
export const swarmBoardDomain = defineDomain({
    name: 'swarm_board',
    version: 1,
    tables: { boards: domainTable(boardSchema) },
});
//# sourceMappingURL=board-types.js.map