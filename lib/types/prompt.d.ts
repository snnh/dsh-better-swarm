/** Model-facing prompts for swarm members and the optional synthesis round. @module @snnh/dsh-better-swarm/prompt */
import type { ResolvedConfig } from './config.ts';
import type { SwarmMemberRecord } from './board-types.ts';
import type { SpawnSwarmResult, SwarmMemberOutcome } from './spawn-types.ts';
/**
 * Build the initial task for one member, including roster and collaboration workflow.
 * @param swarmId - board id shared by the swarm.
 * @param roster - complete roster with roles, models, and task excerpts.
 * @param self - roster entry of the member being started.
 * @param task - filled-in task template for this member.
 * @returns the durable user-role task delivered to the child agent.
 */
export declare function buildMemberPrompt(swarmId: string, roster: readonly SwarmMemberRecord[], self: SwarmMemberRecord, task: string): string;
/** Build the no-tool synthesis request messages. */
export declare function buildSynthesisRequest(requestTemplate: string, outcomes: readonly SwarmMemberOutcome[], roster: readonly SwarmMemberRecord[], boardDigest: string | undefined): {
    system: string;
    userText: string;
};
/** Bound one member conclusion and mark truncation. */
export declare function boundConclusion(text: string, limit: number): {
    text: string;
    truncated: boolean;
};
/** System-prompt policy for a root Session whose Swarm mode is enabled. */
export declare function swarmSystemPrompt(config: ResolvedConfig): string;
/** Build the compact roster excerpt for one task. */
export declare function taskExcerpt(task: string, config: ResolvedConfig): string;
/** Format one member task/route label for activation `label`. */
export declare function memberLabel(swarmId: string, index: number, total: number, excerpt: string): string;
/** Render the raw conclusions and digest without synthesis (also used in fallback notes). */
export declare function renderConclusions(result: SpawnSwarmResult): string;
//# sourceMappingURL=prompt.d.ts.map