/** Deployment configuration for the swarm plugin. @module @snnh/dsh-better-swarm/config */
import z from '@deepseek-ai/schemastery';
import { SwarmError } from './error.js';
/** Loader-facing configuration schema with defaults and bounds. */
export const Config = z.object({
    enabled: z.boolean().default(true),
    defaultEnabled: z.boolean().default(true),
    provider: z.string().min(1).default('spawn'),
    maxMembers: z.number().step(1).min(2).max(64).default(16),
    maxConcurrentMembers: z.number().step(1).min(1).max(64).default(4),
    maxPostChars: z.number().step(1).min(1).max(4000).default(500),
    maxConclusionChars: z.number().step(1).min(1).max(1_000_000).default(64_000),
    memberMaxTurns: z.number().step(1).min(1).max(1000),
    defaultWaitTimeoutSeconds: z.number().step(1).min(1).max(3600).default(120),
    maxWaitTimeoutSeconds: z.number().step(1).min(1).max(3600).default(300),
    boardRecentPosts: z.number().step(1).min(1).max(500).default(50),
    boardMaxBytes: z.number().step(1).min(256).max(1_048_576).default(8192),
    boardWaitPosts: z.number().step(1).min(1).max(500).default(50),
    boardWaitMaxBytes: z.number().step(1).min(256).max(1_048_576).default(8192),
    boardAggregateThreshold: z.number().step(1).min(1).max(100_000).default(80),
    boardAggregateBytes: z.number().step(1).min(256).max(1_048_576).default(4096),
    boardPriorityPosts: z.number().step(1).min(0).max(500).default(20),
    boardDigestPinned: z.number().step(1).min(0).max(100).default(5),
    boardDigestTail: z.number().step(1).min(0).max(100).default(3),
    boardDigestBytes: z.number().step(1).min(256).max(1_048_576).default(4096),
    digestEntryChars: z.number().step(1).min(20).max(2000).default(120),
    taskExcerptChars: z.number().step(1).min(16).max(2000).default(80),
    defaultRole: z.string().min(1),
    agentPreset: z.string().min(1),
    maxDepth: z.union([z.natural().max(Number.MAX_SAFE_INTEGER), z.const('provider-managed')]),
    maxOutputChars: z.number().step(1).min(256).max(1_000_000).default(16_000),
    maxSynthesisChars: z.number().step(1).min(1).max(1_000_000).default(32_000),
    synthesisEnabled: z.boolean().default(true),
});
function boundedInteger(name, value, fallback, min, max) {
    if (value === undefined)
        return fallback;
    if (!Number.isSafeInteger(value) || value < min || value > max) {
        throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: ${String(name)} must be an integer between ${min} and ${max}, got ${String(value)}`);
    }
    return value;
}
function nonEmpty(name, value) {
    if (value === undefined)
        return undefined;
    const trimmed = value.trim();
    if (trimmed.length === 0) {
        throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: ${String(name)} must be a non-empty string`);
    }
    return trimmed;
}
/**
 * Validate one direct configuration and resolve defaults.
 * @param config - configuration supplied by the loader or a direct test.
 * @returns validated settings with every tunable value resolved.
 * @throws {@link SwarmError} with `SWARM_CONFIG_INVALID` for an out-of-range or empty value.
 */
export function resolveConfig(config = {}) {
    const provider = nonEmpty('provider', config.provider) ?? 'spawn';
    const defaultWaitTimeoutSeconds = boundedInteger('defaultWaitTimeoutSeconds', config.defaultWaitTimeoutSeconds, 120, 1, 3600);
    const maxWaitTimeoutSeconds = boundedInteger('maxWaitTimeoutSeconds', config.maxWaitTimeoutSeconds, 300, 1, 3600);
    if (defaultWaitTimeoutSeconds > maxWaitTimeoutSeconds) {
        throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: defaultWaitTimeoutSeconds (${defaultWaitTimeoutSeconds}) must not exceed maxWaitTimeoutSeconds (${maxWaitTimeoutSeconds})`);
    }
    const defaultRole = nonEmpty('defaultRole', config.defaultRole);
    const agentPreset = nonEmpty('agentPreset', config.agentPreset);
    const maxDepth = validateMaxDepth(config.maxDepth);
    const memberMaxTurns = config.memberMaxTurns === undefined
        ? undefined
        : boundedInteger('memberMaxTurns', config.memberMaxTurns, 1, 1, 1000);
    return {
        enabled: config.enabled ?? true,
        defaultEnabled: config.defaultEnabled ?? true,
        provider,
        maxMembers: boundedInteger('maxMembers', config.maxMembers, 16, 2, 64),
        maxConcurrentMembers: boundedInteger('maxConcurrentMembers', config.maxConcurrentMembers, 4, 1, 64),
        maxPostChars: boundedInteger('maxPostChars', config.maxPostChars, 500, 1, 4000),
        maxConclusionChars: boundedInteger('maxConclusionChars', config.maxConclusionChars, 64_000, 1, 1_000_000),
        ...(memberMaxTurns === undefined ? {} : { memberMaxTurns }),
        defaultWaitTimeoutSeconds,
        maxWaitTimeoutSeconds,
        boardRecentPosts: boundedInteger('boardRecentPosts', config.boardRecentPosts, 50, 1, 500),
        boardMaxBytes: boundedInteger('boardMaxBytes', config.boardMaxBytes, 8_192, 256, 1_048_576),
        boardWaitPosts: boundedInteger('boardWaitPosts', config.boardWaitPosts, 50, 1, 500),
        boardWaitMaxBytes: boundedInteger('boardWaitMaxBytes', config.boardWaitMaxBytes, 8_192, 256, 1_048_576),
        boardAggregateThreshold: boundedInteger('boardAggregateThreshold', config.boardAggregateThreshold, 80, 1, 100_000),
        boardAggregateBytes: boundedInteger('boardAggregateBytes', config.boardAggregateBytes, 4_096, 256, 1_048_576),
        boardPriorityPosts: boundedInteger('boardPriorityPosts', config.boardPriorityPosts, 20, 0, 500),
        boardDigestPinned: boundedInteger('boardDigestPinned', config.boardDigestPinned, 5, 0, 100),
        boardDigestTail: boundedInteger('boardDigestTail', config.boardDigestTail, 3, 0, 100),
        boardDigestBytes: boundedInteger('boardDigestBytes', config.boardDigestBytes, 4_096, 256, 1_048_576),
        digestEntryChars: boundedInteger('digestEntryChars', config.digestEntryChars, 120, 20, 2000),
        taskExcerptChars: boundedInteger('taskExcerptChars', config.taskExcerptChars, 80, 16, 2000),
        ...(defaultRole === undefined ? {} : { defaultRole }),
        ...(agentPreset === undefined ? {} : { agentPreset }),
        ...(maxDepth === undefined ? {} : { maxDepth }),
        maxOutputChars: boundedInteger('maxOutputChars', config.maxOutputChars, 16_000, 256, 1_000_000),
        maxSynthesisChars: boundedInteger('maxSynthesisChars', config.maxSynthesisChars, 32_000, 1, 1_000_000),
        synthesisEnabled: config.synthesisEnabled ?? true,
    };
}
function validateMaxDepth(value) {
    if (value === undefined || value === 'provider-managed')
        return value;
    if (!Number.isSafeInteger(value) || value < 0) {
        throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: maxDepth must be a non-negative integer or "provider-managed", got ${String(value)}`);
    }
    return value;
}
//# sourceMappingURL=config.js.map