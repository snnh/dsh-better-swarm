/** Deployment configuration for the swarm plugin. @module @snnh/dsh-better-swarm/config */
import z from '@deepseek-ai/schemastery'
import { SwarmError } from './error.ts'

/** Deployment-facing swarm settings as accepted from `cordis.yml`. */
export interface Config {
  /** Register swarm tools while true; defaults to true. */
  enabled?: boolean
  /** Default per-session Swarm mode when a Session has no saved selection; defaults to true. */
  defaultEnabled?: boolean
  /** Registered DSH subagent provider used for every member; defaults to `spawn`. */
  provider?: string
  /** Maximum swarm items in one call; defaults to 16, range 2–64. */
  maxMembers?: number
  /** Maximum swarm members running at once in one call; defaults to 4, range 1–64. */
  maxConcurrentMembers?: number
  /** Maximum characters kept from one board post; defaults to 500, range 1–4000. */
  maxPostChars?: number
  /** Maximum characters kept from one member conclusion; defaults to 64000, range 1–1000000. */
  maxConclusionChars?: number
  /** Default maximum model steps per member; omitted means unlimited, range 1–1000. */
  memberMaxTurns?: number
  /** Default `swarm_wait` timeout in seconds; defaults to 120, range 1–3600. */
  defaultWaitTimeoutSeconds?: number
  /** Maximum `swarm_wait` timeout in seconds; defaults to 300, range 1–3600. */
  maxWaitTimeoutSeconds?: number
  /** Broadcaster entries shown verbatim before older entries are aggregated; defaults to 50, range 1–500. */
  boardRecentPosts?: number
  /** Serialized entry byte budget for one board read; defaults to 8192, range 256–1048576. */
  boardMaxBytes?: number
  /** Maximum matching entries returned by one `swarm_wait`; defaults to 50, range 1–500. */
  boardWaitPosts?: number
  /** Byte budget for matching entries returned by one `swarm_wait`; defaults to 8192, range 256–1048576. */
  boardWaitMaxBytes?: number
  /** Visible entry count above which older broadcast posts are aggregated; defaults to 80, range 1–100000. */
  boardAggregateThreshold?: number
  /** Byte budget for the aggregated old-broadcast section; defaults to 4096, range 256–1048576. */
  boardAggregateBytes?: number
  /** Maximum old private/@mention entries retained in the priority section; defaults to 20, range 0–500. */
  boardPriorityPosts?: number
  /** Maximum decisions and blockers pinned in the board digest; defaults to 5, range 0–100. */
  boardDigestPinned?: number
  /** Maximum recent broadcast posts shown in the board digest; defaults to 3, range 0–100. */
  boardDigestTail?: number
  /** Total UTF-8 byte budget for the broadcast board digest; defaults to 4096, range 256–1048576. */
  boardDigestBytes?: number
  /** Maximum characters per entry in the board digest; defaults to 120, range 20–2000. */
  digestEntryChars?: number
  /** Maximum characters of each member task shown in the roster; defaults to 80, range 16–2000. */
  taskExcerptChars?: number
  /** Default role id resolved through an installed role-config service; omitted inherits the parent model. */
  defaultRole?: string
  /** Default DSH agent preset for members; omitted joins the parent composition. */
  agentPreset?: string
  /** Delegation depth limit for members; omitted inherits the host subagent default, range 0..MAX_SAFE_INTEGER or `provider-managed`. */
  maxDepth?: number | 'provider-managed'
  /** Total character budget for one rendered `spawn_swarm` output; defaults to 16000, range 256–1000000. */
  maxOutputChars?: number
  /** Maximum characters kept from the synthesis report; defaults to 32000, range 1–1000000. */
  maxSynthesisChars?: number
  /** Whether `spawn_swarm` may request the optional no-tool synthesis round; defaults to true. */
  synthesisEnabled?: boolean
}

/** Validated swarm settings with defaults resolved. */
export interface ResolvedConfig {
  readonly enabled: boolean
  readonly defaultEnabled: boolean
  readonly provider: string
  readonly maxMembers: number
  readonly maxConcurrentMembers: number
  readonly maxPostChars: number
  readonly maxConclusionChars: number
  readonly memberMaxTurns?: number
  readonly defaultWaitTimeoutSeconds: number
  readonly maxWaitTimeoutSeconds: number
  readonly boardRecentPosts: number
  readonly boardMaxBytes: number
  readonly boardWaitPosts: number
  readonly boardWaitMaxBytes: number
  readonly boardAggregateThreshold: number
  readonly boardAggregateBytes: number
  readonly boardPriorityPosts: number
  readonly boardDigestPinned: number
  readonly boardDigestTail: number
  readonly boardDigestBytes: number
  readonly digestEntryChars: number
  readonly taskExcerptChars: number
  readonly defaultRole?: string
  readonly agentPreset?: string
  readonly maxDepth?: number | 'provider-managed'
  readonly maxOutputChars: number
  readonly maxSynthesisChars: number
  readonly synthesisEnabled: boolean
}

/** Loader-facing configuration schema with defaults and bounds. */
export const Config: z<Config> = z.object({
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
  maxDepth: z.union([z.natural().max(Number.MAX_SAFE_INTEGER), z.const('provider-managed' as const)]),
  maxOutputChars: z.number().step(1).min(256).max(1_000_000).default(16_000),
  maxSynthesisChars: z.number().step(1).min(1).max(1_000_000).default(32_000),
  synthesisEnabled: z.boolean().default(true),
})

function boundedInteger(name: keyof Config, value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined) return fallback
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: ${String(name)} must be an integer between ${min} and ${max}, got ${String(value)}`)
  }
  return value
}

function nonEmpty(name: keyof Config, value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: ${String(name)} must be a non-empty string`)
  }
  return trimmed
}

/**
 * Validate one direct configuration and resolve defaults.
 * @param config - configuration supplied by the loader or a direct test.
 * @returns validated settings with every tunable value resolved.
 * @throws {@link SwarmError} with `SWARM_CONFIG_INVALID` for an out-of-range or empty value.
 */
export function resolveConfig(config: Config = {}): ResolvedConfig {
  const provider = nonEmpty('provider', config.provider) ?? 'spawn'
  const defaultWaitTimeoutSeconds = boundedInteger('defaultWaitTimeoutSeconds', config.defaultWaitTimeoutSeconds, 120, 1, 3600)
  const maxWaitTimeoutSeconds = boundedInteger('maxWaitTimeoutSeconds', config.maxWaitTimeoutSeconds, 300, 1, 3600)
  if (defaultWaitTimeoutSeconds > maxWaitTimeoutSeconds) {
    throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: defaultWaitTimeoutSeconds (${defaultWaitTimeoutSeconds}) must not exceed maxWaitTimeoutSeconds (${maxWaitTimeoutSeconds})`)
  }
  const defaultRole = nonEmpty('defaultRole', config.defaultRole)
  const agentPreset = nonEmpty('agentPreset', config.agentPreset)
  const maxDepth = validateMaxDepth(config.maxDepth)
  const memberMaxTurns = config.memberMaxTurns === undefined
    ? undefined
    : boundedInteger('memberMaxTurns', config.memberMaxTurns, 1, 1, 1000)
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
  }
}

function validateMaxDepth(value: number | 'provider-managed' | undefined): number | 'provider-managed' | undefined {
  if (value === undefined || value === 'provider-managed') return value
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: maxDepth must be a non-negative integer or "provider-managed", got ${String(value)}`)
  }
  return value
}
