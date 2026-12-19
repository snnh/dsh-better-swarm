/** Durable board records and storage domain declaration. @module @snnh/dsh-better-swarm/board-types */
import { z } from 'zod';
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain';
import { SWARM_AUDIT_EVENTS, SWARM_AUDIT_KINDS, SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES } from './swarm-types.js';
export { SWARM_AUDIT_EVENTS, SWARM_AUDIT_KINDS, SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES, isSwarmBoardKind } from './swarm-types.js';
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
    turns: z.number().int().min(0).exactOptional(),
    toolsUsed: z.number().int().min(0).exactOptional(),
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
const auditSchema = z.object({
    id: z.string().min(1),
    seq: z.number().int().min(1),
    ts: z.string().min(1),
    kind: z.enum(SWARM_AUDIT_KINDS),
    event: z.enum(SWARM_AUDIT_EVENTS),
    member: z.string().min(1).exactOptional(),
    reason: z.string().exactOptional(),
}).strict();
const boardSchema = z.object({
    id: z.string().min(1),
    parentSessionId: z.string().min(1),
    createdAt: z.number(),
    members: z.array(memberSchema),
    posts: z.array(postSchema),
    audit: z.array(auditSchema).exactOptional(),
}).strict();
/** Storage domain holding swarm board records by swarm id. */
export const swarmBoardDomain = defineDomain({
    name: 'swarm_board',
    version: 2,
    compatibleVersions: [1],
    tables: { boards: domainTable(boardSchema) },
});
//# sourceMappingURL=board-types.js.map