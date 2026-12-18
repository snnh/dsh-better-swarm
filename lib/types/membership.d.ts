/** Active swarm membership and per-agent swarm tool visibility. @module @snnh/dsh-better-swarm/membership */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { SessionId } from '@deepseek-ai/dsh-session';
import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline';
/** Tools every active swarm member can call. */
export declare const BOARD_TOOL_NAMES: readonly ['swarm_board_post', 'swarm_board_read', 'swarm_wait'];
/** Tool visible to non-member agents when Swarm mode is enabled. */
export declare const SPAWN_TOOL_NAME = "spawn_swarm";
/** Membership facts needed by member-only board tools. */
export interface SwarmMemberContext {
    readonly swarmId: string;
    readonly member: string;
    readonly index: number;
    readonly total: number;
}
/**
 * Report whether an agent is the root of its live subagent tree.
 * @param ctx - context providing the subagent runtime.
 * @param agent - candidate agent.
 * @returns true only when the runtime accepts the agent and it is its own root.
 */
export declare function isSessionRoot(ctx: Pick<Context, 'subagents'>, agent: Agent): boolean;
/** Tracks live swarm members and exposes the right swarm tools per agent. */
export declare class SwarmMembership {
    private readonly ctx;
    private readonly canSpawn;
    private readonly members;
    readonly tools: AgentToolRegistry;
    /**
     * @param ctx - plugin context owning Agent lifecycle listeners.
     * @param canSpawn - resolves whether Swarm mode allows an agent to start a swarm.
     */
    constructor(ctx: Context, canSpawn: (agent: Agent) => boolean);
    /** Reserve membership before child creation so its first step sees the tools. */
    register(childId: SessionId, context: SwarmMemberContext): void;
    /** Remove membership when a member no longer runs under its coordinator. */
    unregister(childId: SessionId): void;
    /** Return the swarm context of a live member agent. */
    contextOf(agent: Agent | undefined): SwarmMemberContext | undefined;
    /** Recompute the swarm tools one agent sees. */
    syncAgent(agent: Agent): void;
    /** Recompute tool visibility for every live Agent after a mode change or plugin load. */
    syncAll(): void;
}
//# sourceMappingURL=membership.d.ts.map