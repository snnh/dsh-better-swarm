/** Host session projection, plugin-record writers, and recorder for Swarm UI state. @module @snnh/dsh-swarm/projection */
import { z } from 'zod';
import { appendPluginRecord, pluginRecordOf } from '@deepseek-ai/dsh-session-store';
import { SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES } from './swarm-types.js';
const memberSnapshotSchema = z.object({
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
const postSnapshotSchema = z.object({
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
const synthesisSnapshotSchema = z.object({
    status: z.enum(['completed', 'failed']),
    report: z.string().exactOptional(),
    truncated: z.boolean().exactOptional(),
    error: z.string().exactOptional(),
    role: z.string().exactOptional(),
    provider: z.string().min(1),
    model: z.string().min(1),
}).strict();
const boardSnapshotSchema = z.object({
    id: z.string().min(1),
    createdAt: z.number(),
    updatedAt: z.number(),
    members: z.array(memberSnapshotSchema),
    posts: z.array(postSnapshotSchema),
    digest: z.string().exactOptional(),
    synthesis: synthesisSnapshotSchema.exactOptional(),
    endedAt: z.number().exactOptional(),
    outcome: z.enum(['completed', 'failed', 'aborted']).exactOptional(),
}).strict();
/** zod schema for the Client-visible Swarm projection. */
export const swarmProjectionViewSchema = z.object({
    mode: z.boolean(),
    swarms: z.array(boardSnapshotSchema),
    failure: z.string().exactOptional(),
}).strict();
const modeRecordSchema = z.object({ enabled: z.boolean() }).strict();
const rosterRecordSchema = z.object({
    swarmId: z.string().min(1),
    createdAt: z.number(),
    members: z.array(memberSnapshotSchema),
}).strict();
const statusRecordSchema = z.object({
    swarmId: z.string().min(1),
    member: z.string().min(1),
    status: z.enum(SWARM_MEMBER_STATUSES),
    at: z.number(),
    reason: z.string().exactOptional(),
}).strict();
const postRecordSchema = z.object({
    swarmId: z.string().min(1),
    post: postSnapshotSchema,
}).strict();
const endRecordSchema = z.object({
    swarmId: z.string().min(1),
    endedAt: z.number(),
    outcome: z.enum(['completed', 'failed', 'aborted']),
    digest: z.string().exactOptional(),
    synthesis: synthesisSnapshotSchema.exactOptional(),
}).strict();
const stateSchema = z.object({
    inheritedEventCount: z.number().int().nonnegative(),
    mode: z.boolean().exactOptional(),
    swarms: z.array(boardSnapshotSchema),
    failure: z.string().exactOptional(),
}).strict();
function parseRecord(schema, data) {
    return schema.parse(data);
}
function applySwarmRecord(state, event) {
    if (event.seq < state.inheritedEventCount)
        return state;
    const record = pluginRecordOf(event);
    if (record === undefined)
        return state;
    if (state.failure !== undefined)
        return state;
    try {
        switch (record.type) {
            case 'plugin:swarm/mode': {
                const data = parseRecord(modeRecordSchema, record.data);
                return { ...state, mode: data.enabled };
            }
            case 'plugin:swarm/roster': {
                const data = parseRecord(rosterRecordSchema, record.data);
                if (state.swarms.some(board => board.id === data.swarmId))
                    return state;
                const board = {
                    id: data.swarmId,
                    createdAt: data.createdAt,
                    updatedAt: data.createdAt,
                    members: data.members,
                    posts: [],
                };
                return { ...state, swarms: [...state.swarms, board] };
            }
            case 'plugin:swarm/status': {
                const data = parseRecord(statusRecordSchema, record.data);
                let changed = false;
                const swarms = state.swarms.map((board) => {
                    if (board.id !== data.swarmId)
                        return board;
                    let memberChanged = false;
                    const members = board.members.map((member) => {
                        if (member.name !== data.member)
                            return member;
                        memberChanged = true;
                        const terminal = data.status === 'completed' || data.status === 'failed' || data.status === 'aborted';
                        return {
                            ...member,
                            status: data.status,
                            ...(data.status === 'started' ? { startedAt: data.at } : {}),
                            ...(terminal ? { endedAt: data.at } : {}),
                            ...(data.reason === undefined ? {} : { reason: data.reason }),
                        };
                    });
                    if (!memberChanged)
                        return board;
                    changed = true;
                    return { ...board, members, updatedAt: data.at };
                });
                return changed ? { ...state, swarms } : state;
            }
            case 'plugin:swarm/post': {
                const data = parseRecord(postRecordSchema, record.data);
                let changed = false;
                const swarms = state.swarms.map((board) => {
                    if (board.id !== data.swarmId)
                        return board;
                    if (board.posts.some(post => post.id === data.post.id))
                        return board;
                    changed = true;
                    return { ...board, posts: [...board.posts, data.post], updatedAt: event.time };
                });
                return changed ? { ...state, swarms } : state;
            }
            case 'plugin:swarm/end': {
                const data = parseRecord(endRecordSchema, record.data);
                let changed = false;
                const swarms = state.swarms.map((board) => {
                    if (board.id !== data.swarmId)
                        return board;
                    changed = true;
                    return {
                        ...board,
                        endedAt: data.endedAt,
                        updatedAt: data.endedAt,
                        outcome: data.outcome,
                        ...(data.digest === undefined ? {} : { digest: data.digest }),
                        ...(data.synthesis === undefined ? {} : { synthesis: data.synthesis }),
                    };
                });
                return changed ? { ...state, swarms } : state;
            }
            default: return state;
        }
    }
    catch (error) {
        return { ...state, failure: error instanceof Error ? error.message : String(error) };
    }
}
/**
 * Create the Swarm projection definition for one deployment default.
 * @param defaultEnabled - effective mode when a Session has no saved selection.
 * @returns projection definition carrying the wire view used by the Client.
 */
export function createSwarmProjection(defaultEnabled) {
    const views = new WeakMap();
    const view = (state) => {
        const cached = views.get(state);
        if (cached !== undefined)
            return cached;
        const built = {
            mode: state.mode ?? defaultEnabled,
            swarms: state.swarms,
            ...(state.failure === undefined ? {} : { failure: state.failure }),
        };
        views.set(state, built);
        return built;
    };
    return {
        key: 'swarm',
        stateVersion: 1,
        stateSchema,
        init: (_header, inheritedEventCount) => ({
            inheritedEventCount,
            swarms: [],
        }),
        apply: applySwarmRecord,
        wire: { viewSchema: swarmProjectionViewSchema, view, summary: false },
    };
}
function snapshotMember(member) {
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
    };
}
function snapshotPost(post) {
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
    };
}
function snapshotSynthesis(synthesis) {
    return {
        status: synthesis.status,
        ...(synthesis.report === undefined ? {} : { report: synthesis.report }),
        ...(synthesis.truncated === undefined ? {} : { truncated: synthesis.truncated }),
        ...(synthesis.error === undefined ? {} : { error: synthesis.error }),
        ...(synthesis.role === undefined ? {} : { role: synthesis.role }),
        provider: synthesis.provider,
        model: synthesis.model,
    };
}
/** Writes best-effort plugin records that feed the Client Swarm projection. */
export class SwarmRecorder {
    ctx;
    sessions = new Map();
    /** @param ctx - plugin context used for warning logs. */
    constructor(ctx) {
        this.ctx = ctx;
    }
    warn(message, error) {
        this.ctx.logger.warn(`${message}: ${error instanceof Error ? error.message : String(error)}`);
    }
    write(swarmId, type, data) {
        const session = this.sessions.get(swarmId);
        if (session === undefined)
            return;
        try {
            appendPluginRecord(session, type, data);
        }
        catch (error) {
            this.warn(`swarm: could not record ${type}`, error);
        }
    }
    /** Bind a live root Session for one swarm id. */
    attach(swarmId, session) {
        this.sessions.set(swarmId, session);
    }
    /** Write the board roster after the durable board record exists. */
    recordRoster(swarmId, createdAt, members) {
        this.write(swarmId, 'plugin:swarm/roster', { swarmId, createdAt, members: members.map(snapshotMember) });
    }
    /** Write one member lifecycle transition. */
    recordStatus(swarmId, member, status, at, reason) {
        this.write(swarmId, 'plugin:swarm/status', {
            swarmId,
            member,
            status,
            at,
            ...(reason === undefined ? {} : { reason }),
        });
    }
    /** Mirror a post that reached the durable board. */
    postAdded(swarmId, post) {
        this.write(swarmId, 'plugin:swarm/post', { swarmId, post: snapshotPost(post) });
    }
    /** Mirror a member start transition. */
    memberStarted(swarmId, name, at) {
        this.recordStatus(swarmId, name, 'started', at);
    }
    /** Mirror a member terminal transition. */
    memberEnded(swarmId, name, status, at, reason) {
        this.recordStatus(swarmId, name, status, at, reason);
    }
    /** Mirror queued members that never started. */
    queuedAborted(swarmId, names, at, reason) {
        for (const name of names) {
            this.recordStatus(swarmId, name, 'aborted', at, reason);
        }
    }
    /** Write the final ending, digest, and synthesis, then release the Session binding. */
    recordEnd(swarmId, endedAt, outcome, digest, synthesis) {
        this.write(swarmId, 'plugin:swarm/end', {
            swarmId,
            endedAt,
            outcome,
            ...(digest === undefined ? {} : { digest }),
            ...(synthesis === undefined ? {} : { synthesis: snapshotSynthesis(synthesis) }),
        });
        this.sessions.delete(swarmId);
    }
    /** Release a Session binding after a failed start. */
    detach(swarmId) {
        this.sessions.delete(swarmId);
    }
}
//# sourceMappingURL=projection.js.map