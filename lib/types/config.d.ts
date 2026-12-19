/** Deployment configuration for the swarm plugin. @module @snnh/dsh-better-swarm/config */
import type { Volatile } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
/** Deployment-facing swarm settings as accepted from `cordis.yml`. */
export interface Config {
    /** Register swarm tools while true; defaults to true. */
    enabled?: boolean;
    /** Default per-session Swarm mode when a Session has no saved selection; defaults to true. */
    defaultEnabled?: boolean;
    /** Registered DSH subagent provider used for every member; defaults to `spawn`. */
    provider?: string;
    /** Maximum swarm items in one call; defaults to 16, range 2–64. Editable live. */
    maxMembers?: number;
    /** Maximum swarm members running at once in one call; defaults to 4, range 1–64. Editable live. */
    maxConcurrentMembers?: number;
    /** Maximum characters kept from one board post; defaults to 500, range 1–4000. */
    maxPostChars?: number;
    /** Maximum characters kept from one member conclusion; defaults to 64000, range 1–1000000. */
    maxConclusionChars?: number;
    /** Default maximum model steps per member; omitted means unlimited, range 1–1000. Editable live. */
    memberMaxTurns?: number;
    /** Default `swarm_wait` timeout in seconds; defaults to 120, range 1–3600. */
    defaultWaitTimeoutSeconds?: number;
    /** Maximum `swarm_wait` timeout in seconds; defaults to 300, range 1–3600. */
    maxWaitTimeoutSeconds?: number;
    /** Broadcaster entries shown verbatim before older entries are aggregated; defaults to 50, range 1–500. */
    boardRecentPosts?: number;
    /** Serialized entry byte budget for one board read; defaults to 8192, range 256–1048576. */
    boardMaxBytes?: number;
    /** Maximum matching entries returned by one `swarm_wait`; defaults to 50, range 1–500. */
    boardWaitPosts?: number;
    /** Byte budget for matching entries returned by one `swarm_wait`; defaults to 8192, range 256–1048576. */
    boardWaitMaxBytes?: number;
    /** Visible entry count above which older broadcast posts are aggregated; defaults to 80, range 1–100000. */
    boardAggregateThreshold?: number;
    /** Byte budget for the aggregated old-broadcast section; defaults to 4096, range 256–1048576. */
    boardAggregateBytes?: number;
    /** Maximum old private/@mention entries retained in the priority section; defaults to 20, range 0–500. */
    boardPriorityPosts?: number;
    /** Maximum decisions and blockers pinned in the board digest; defaults to 5, range 0–100. */
    boardDigestPinned?: number;
    /** Maximum recent broadcast posts shown in the board digest; defaults to 3, range 0–100. */
    boardDigestTail?: number;
    /** Total UTF-8 byte budget for the broadcast board digest; defaults to 4096, range 256–1048576. */
    boardDigestBytes?: number;
    /** Maximum characters per entry in the board digest; defaults to 120, range 20–2000. */
    digestEntryChars?: number;
    /** Maximum characters of each member task shown in the roster; defaults to 80, range 16–2000. */
    taskExcerptChars?: number;
    /** Default role id resolved through an installed role-config service; omitted inherits the parent model. */
    defaultRole?: string;
    /** Default DSH agent preset for members; omitted joins the parent composition. */
    agentPreset?: string;
    /** Delegation depth limit for members; omitted inherits the host subagent default, range 0..MAX_SAFE_INTEGER or `provider-managed`. */
    maxDepth?: number | 'provider-managed';
    /** Total character budget for one rendered `spawn_swarm` output; defaults to 16000, range 256–1000000. */
    maxOutputChars?: number;
    /** Maximum characters kept from the synthesis report; defaults to 32000, range 1–1000000. */
    maxSynthesisChars?: number;
    /** Whether `spawn_swarm` may request the optional no-tool synthesis round; defaults to true. Editable live. */
    synthesisEnabled?: boolean;
    /** Whether the root agent receives the Swarm system-prompt section while Swarm mode is on; defaults to true. Editable live. */
    systemPromptEnabled?: boolean;
}
/** Loader-facing configuration with live references for settings editable without remounting the plugin. */
export interface PluginConfig extends Omit<Config, 'maxMembers' | 'maxConcurrentMembers' | 'memberMaxTurns' | 'synthesisEnabled' | 'systemPromptEnabled'> {
    /** Maximum swarm items in one call; defaults to 16, range 2–64. */
    readonly maxMembers: Volatile<number>;
    /** Maximum swarm members running at once in one call; defaults to 4, range 1–64. */
    readonly maxConcurrentMembers: Volatile<number>;
    /** Default maximum model steps per member; omitted means unlimited, range 1–1000. */
    readonly memberMaxTurns: Volatile<number | undefined>;
    /** Whether `spawn_swarm` may request the optional synthesis round. */
    readonly synthesisEnabled: Volatile<boolean>;
    /** Whether the root agent receives the Swarm system-prompt section while Swarm mode is on. */
    readonly systemPromptEnabled: Volatile<boolean>;
}
/** Validated swarm settings with defaults resolved. */
export interface ResolvedConfig {
    readonly enabled: boolean;
    readonly defaultEnabled: boolean;
    readonly provider: string;
    readonly maxMembers: number;
    readonly maxConcurrentMembers: number;
    readonly maxPostChars: number;
    readonly maxConclusionChars: number;
    readonly memberMaxTurns?: number;
    readonly defaultWaitTimeoutSeconds: number;
    readonly maxWaitTimeoutSeconds: number;
    readonly boardRecentPosts: number;
    readonly boardMaxBytes: number;
    readonly boardWaitPosts: number;
    readonly boardWaitMaxBytes: number;
    readonly boardAggregateThreshold: number;
    readonly boardAggregateBytes: number;
    readonly boardPriorityPosts: number;
    readonly boardDigestPinned: number;
    readonly boardDigestTail: number;
    readonly boardDigestBytes: number;
    readonly digestEntryChars: number;
    readonly taskExcerptChars: number;
    readonly defaultRole?: string;
    readonly agentPreset?: string;
    readonly maxDepth?: number | 'provider-managed';
    readonly maxOutputChars: number;
    readonly maxSynthesisChars: number;
    readonly synthesisEnabled: boolean;
    readonly systemPromptEnabled: boolean;
}
/** Loader-facing configuration schema with defaults, bounds, and live-editable fields. */
export declare const Config: z<Partial<Config>, PluginConfig>;
/**
 * Validate one configuration and resolve defaults, reading live references when present.
 * @param config - configuration supplied by the loader (with live references) or a direct test (plain values).
 * @returns validated settings with every tunable value resolved.
 * @throws {@link SwarmError} with `SWARM_CONFIG_INVALID` for an out-of-range or empty value.
 */
export declare function resolveConfig(config?: Config | PluginConfig): ResolvedConfig;
/**
 * Re-read live configuration references into an existing resolved settings object.
 * @param target - the resolved object shared by the running plugin services.
 * @param config - loader configuration whose live references changed.
 * @throws {@link SwarmError} when the candidate values fail validation; the target is left unchanged then.
 */
export declare function updateResolvedConfig(target: ResolvedConfig, config: Config | PluginConfig): void;
//# sourceMappingURL=config.d.ts.map