/** Model-facing swarm tools: spawn_swarm and member-only board tools. @module @snnh/dsh-better-swarm/tools */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { ResolvedConfig } from './config.ts';
import type { SwarmBoardService } from './board.ts';
import type { SwarmMembership } from './membership.ts';
import type { SwarmRuntime } from './runtime.ts';
import type { SwarmEngine } from './swarm.ts';
/** Dependencies shared by all registered swarm tools. */
export interface SwarmToolDeps {
    readonly ctx: Context;
    readonly config: ResolvedConfig;
    readonly board: SwarmBoardService;
    readonly membership: SwarmMembership;
    readonly engine: SwarmEngine;
    readonly runtime: SwarmRuntime;
    readonly canSpawn: (agent: Agent) => boolean;
}
/** Register `spawn_swarm` and the member-only board tools on the plugin context. */
export declare function registerSwarmTools(deps: SwarmToolDeps): void;
//# sourceMappingURL=tools.d.ts.map