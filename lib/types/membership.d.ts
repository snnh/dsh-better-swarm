/** Active swarm membership and per-agent board tool visibility. @module @snnh/dsh-swarm/membership */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { SessionId } from '@deepseek-ai/dsh-session';
import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline';
/** Tools every active swarm member can call. */
export declare const BOARD_TOOL_NAMES: readonly ['swarm_board_post', 'swarm_board_read', 'swarm_wait'];
/** Membership facts needed by member-only board tools. */
export interface SwarmMemberContext {
    readonly swarmId: string;
    readonly member: string;
    readonly index: number;
    readonly total: number;
}
/** Tracks which live child agents belong to a swarm and exposes board tools only to them. */
export declare class SwarmMembership {
    private readonly members;
    readonly tools: AgentToolRegistry;
    /** @param ctx - plugin context owning Agent lifecycle listeners. */
    constructor(ctx: Context);
    /** Reserve membership before child creation so its first step sees the tools. */
    register(childId: SessionId, context: SwarmMemberContext): void;
    /** Remove membership when a member no longer runs under its coordinator. */
    unregister(childId: SessionId): void;
    /** Return the swarm context of a live member agent. */
    contextOf(agent: Agent | undefined): SwarmMemberContext | undefined;
    /** Recompute the board tools one agent sees. */
    syncAgent(agent: Agent): void;
}
//# sourceMappingURL=membership.d.ts.map