/** Shared result and request types for swarm spawning. @module @snnh/dsh-better-swarm/spawn-types */
import type { SwarmTokenUsage } from './swarm-types.ts';
/** Normalized one swarm item after call-level defaults are merged. */
export interface SwarmItemSpec {
    readonly task: string;
    readonly name?: string;
    readonly agentPreset?: string;
    readonly role?: string;
    readonly provider?: string;
    readonly model?: string;
    readonly reasoning_effort?: string;
    readonly maxTurns?: number;
}
/** Normalized synthesis route request. */
export interface SynthesisRequest {
    readonly role?: string;
    readonly provider?: string;
    readonly model?: string;
    readonly reasoning_effort?: string;
    readonly maxTurns?: number;
}
/** Normalized `spawn_swarm` arguments. */
export interface SwarmSpawnRequest {
    readonly promptTemplate: string;
    readonly items: readonly SwarmItemSpec[];
    readonly agentPreset?: string;
    readonly role?: string;
    readonly provider?: string;
    readonly model?: string;
    readonly reasoning_effort?: string;
    readonly synthesize?: SynthesisRequest;
    readonly maxTurns?: number;
}
/** Final state of one swarm member as returned to the orchestrator. */
export interface SwarmMemberOutcome {
    readonly index: number;
    readonly name: string;
    readonly status: 'completed' | 'failed' | 'aborted';
    readonly childId?: string;
    readonly role?: string;
    readonly provider: string;
    readonly model: string;
    readonly stopReason?: string;
    readonly error?: string;
    readonly conclusion?: string;
    readonly conclusionTruncated?: boolean;
    readonly turns?: number;
    readonly toolsUsed?: number;
}
/** Optional synthesis outcome. Failure is reported here instead of failing the swarm. */
export interface SwarmSynthesisOutcome {
    readonly status: 'completed' | 'failed';
    readonly report?: string;
    readonly truncated?: boolean;
    readonly error?: string;
    readonly role?: string;
    readonly provider: string;
    readonly model: string;
    readonly turns?: number;
    readonly usage?: SwarmTokenUsage;
}
/** Canonical `spawn_swarm` result returned as the tool value. */
export interface SpawnSwarmResult {
    readonly swarmId: string;
    readonly total: number;
    readonly succeeded: number;
    readonly failed: number;
    readonly aborted: number;
    readonly members: SwarmMemberOutcome[];
    readonly boardDigest?: string;
    readonly synthesis?: SwarmSynthesisOutcome;
}
//# sourceMappingURL=spawn-types.d.ts.map