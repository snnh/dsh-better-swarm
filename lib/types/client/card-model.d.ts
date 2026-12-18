/** Defensive parsers for raw Swarm tool arguments and persisted result metadata. @module @snnh/dsh-swarm/client/card-model */
/** One item shown in the Swarm card. */
export interface SwarmCardItem {
    readonly task: string;
    readonly name?: string;
    readonly role?: string;
    readonly agentPreset?: string;
    readonly provider?: string;
    readonly model?: string;
}
/** Parsed spawn_swarm call arguments. */
export interface SwarmCardArgs {
    readonly template: string;
    readonly items: readonly SwarmCardItem[];
}
/** Parsed member result metadata. */
export interface SwarmCardMetaMember {
    readonly index: number;
    readonly name: string;
    readonly status: 'completed' | 'failed' | 'aborted';
    readonly role?: string;
    readonly provider: string;
    readonly model: string;
    readonly error?: string;
    readonly conclusion?: string;
    readonly conclusionTruncated?: boolean;
}
/** Parsed synthesis result metadata. */
export interface SwarmCardMetaSynthesis {
    readonly status: 'completed' | 'failed';
    readonly report?: string;
    readonly truncated?: boolean;
    readonly error?: string;
    readonly role?: string;
    readonly provider: string;
    readonly model: string;
}
/** Parsed spawn_swarm presentation metadata. */
export interface SwarmCardMeta {
    readonly swarmId: string;
    readonly total: number;
    readonly succeeded: number;
    readonly failed: number;
    readonly aborted: number;
    readonly members: readonly SwarmCardMetaMember[];
    readonly boardDigest?: string;
    readonly synthesis?: SwarmCardMetaSynthesis;
}
/**
 * Parse raw spawn_swarm tool arguments; returns undefined while incomplete or malformed.
 * @param raw - raw JSON call arguments.
 * @returns normalized template and items when valid.
 */
export declare function parseSwarmArgs(raw: string | undefined): SwarmCardArgs | undefined;
/**
 * Parse persisted spawn_swarm result metadata; malformed metadata falls back to generic output.
 * @param meta - unvalidated tool-result metadata.
 * @returns normalized result metadata when valid.
 */
export declare function parseSwarmMeta(meta: unknown): SwarmCardMeta | undefined;
//# sourceMappingURL=card-model.d.ts.map