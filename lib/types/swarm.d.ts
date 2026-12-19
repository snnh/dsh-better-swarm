import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { ResolvedConfig } from './config.ts';
import type { SwarmBoardService } from './board.ts';
import type { SwarmMembership } from './membership.ts';
import type { SpawnSwarmResult, SwarmSpawnRequest } from './spawn-types.ts';
import type { SwarmRecorder } from './projection.ts';
/** Orchestrates one `spawn_swarm` call over the managed DSH subagent runtime. */
export declare class SwarmEngine {
    private readonly ctx;
    private readonly config;
    private readonly board;
    private readonly membership;
    private readonly recorder;
    private readonly capacityWaiters;
    private readonly stepGuards;
    private readonly memberProgress;
    private admission;
    /**
     * @param ctx - plugin context with subagents, agents, optional LLM, and model-role services.
     * @param config - resolved plugin configuration.
     * @param board - durable board service.
     * @param membership - per-agent member tool visibility.
     * @param recorder - Session-log projection recorder for the Client UI.
     */
    constructor(ctx: Context, config: ResolvedConfig, board: SwarmBoardService, membership: SwarmMembership, recorder: SwarmRecorder);
    private scheduleProgress;
    private waitForCapacity;
    private withAdmission;
    private startWithCapacity;
    private warn;
    private safeAbortQueued;
    private markStarted;
    private markEnded;
    private runMember;
    private synthesize;
    /**
     * Execute one normalized spawn request to completion.
     * @param request - validated template, items, routing, and optional synthesis fields.
     * @param parent - calling agent.
     * @param signal - combined caller and plugin cancellation.
     * @returns canonical swarm result; throws for invalid arguments or an all-failed batch.
     */
    spawn(request: SwarmSpawnRequest, parent: Agent, signal: AbortSignal): Promise<SpawnSwarmResult>;
}
//# sourceMappingURL=swarm.d.ts.map