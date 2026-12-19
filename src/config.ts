/** Deployment configuration for the swarm plugin. @module @snnh/dsh-better-swarm/config */
import type { Volatile } from '@deepseek-ai/cordis'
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
  /** Maximum swarm items in one call; defaults to 16, range 2–64. Editable live. */
  maxMembers?: number
  /** Maximum swarm members running at once in one call; defaults to 4, range 1–64. Editable live. */
  maxConcurrentMembers?: number
  /** Maximum characters kept from one board post; defaults to 500, range 1–4000. */
  maxPostChars?: number
  /** Maximum characters kept from one member conclusion; defaults to 64000, range 1–1000000. */
  maxConclusionChars?: number
  /** Default maximum model steps per member; omitted means unlimited, range 1–1000. Editable live. */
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
  /** Whether `spawn_swarm` may request the optional no-tool synthesis round; defaults to true. Editable live. */
  synthesisEnabled?: boolean
  /** Whether the root agent receives the Swarm system-prompt section while Swarm mode is on; defaults to true. Editable live. */
  systemPromptEnabled?: boolean
}

/** Loader-facing configuration with live references for settings editable without remounting the plugin. */
export interface PluginConfig extends Omit<Config, 'maxMembers' | 'maxConcurrentMembers' | 'memberMaxTurns' | 'synthesisEnabled' | 'systemPromptEnabled'> {
  /** Maximum swarm items in one call; defaults to 16, range 2–64. */
  readonly maxMembers: Volatile<number>
  /** Maximum swarm members running at once in one call; defaults to 4, range 1–64. */
  readonly maxConcurrentMembers: Volatile<number>
  /** Default maximum model steps per member; omitted means unlimited, range 1–1000. */
  readonly memberMaxTurns: Volatile<number | undefined>
  /** Whether `spawn_swarm` may request the optional synthesis round. */
  readonly synthesisEnabled: Volatile<boolean>
  /** Whether the root agent receives the Swarm system-prompt section while Swarm mode is on. */
  readonly systemPromptEnabled: Volatile<boolean>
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
  readonly systemPromptEnabled: boolean
}

/** Loader-facing configuration schema with defaults, bounds, and live-editable fields. */
export const Config: z<Partial<Config>, PluginConfig> = z.object({
  enabled: z.boolean().default(true),
  defaultEnabled: z.boolean().default(true),
  provider: z.string().min(1).default('spawn'),
  maxMembers: z.number().step(1).min(2).max(64).default(16).volatile(),
  maxConcurrentMembers: z.number().step(1).min(1).max(64).default(4).volatile(),
  maxPostChars: z.number().step(1).min(1).max(4000).default(500),
  maxConclusionChars: z.number().step(1).min(1).max(1_000_000).default(64_000),
  memberMaxTurns: z.number().step(1).min(1).max(1000).volatile(),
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
  synthesisEnabled: z.boolean().default(true).volatile(),
  systemPromptEnabled: z.boolean().default(true).volatile(),
})

function readVolatile(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const getter: unknown = Reflect.get(raw, 'get')
  if (typeof getter !== 'function') return raw
  const value: unknown = Reflect.apply(getter, raw, [])
  return value
}

function readField<K extends keyof Config>(config: Config | PluginConfig, key: K): Config[K] | undefined {
  const raw: unknown = Reflect.get(config, key)
  const value: unknown = readVolatile(raw)
  return value as Config[K] | undefined
}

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
 * Validate one configuration and resolve defaults, reading live references when present.
 * @param config - configuration supplied by the loader (with live references) or a direct test (plain values).
 * @returns validated settings with every tunable value resolved.
 * @throws {@link SwarmError} with `SWARM_CONFIG_INVALID` for an out-of-range or empty value.
 */
export function resolveConfig(config: Config | PluginConfig = {}): ResolvedConfig {
  const provider = nonEmpty('provider', readField(config, 'provider')) ?? 'spawn'
  const defaultWaitTimeoutSeconds = boundedInteger('defaultWaitTimeoutSeconds', readField(config, 'defaultWaitTimeoutSeconds'), 120, 1, 3600)
  const maxWaitTimeoutSeconds = boundedInteger('maxWaitTimeoutSeconds', readField(config, 'maxWaitTimeoutSeconds'), 300, 1, 3600)
  if (defaultWaitTimeoutSeconds > maxWaitTimeoutSeconds) {
    throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: defaultWaitTimeoutSeconds (${defaultWaitTimeoutSeconds}) must not exceed maxWaitTimeoutSeconds (${maxWaitTimeoutSeconds})`)
  }
  const defaultRole = nonEmpty('defaultRole', readField(config, 'defaultRole'))
  const agentPreset = nonEmpty('agentPreset', readField(config, 'agentPreset'))
  const maxDepth = validateMaxDepth(readField(config, 'maxDepth'))
  const memberMaxTurnsValue = readField(config, 'memberMaxTurns')
  const memberMaxTurns = memberMaxTurnsValue === undefined
    ? undefined
    : boundedInteger('memberMaxTurns', memberMaxTurnsValue, 1, 1, 1000)
  return {
    enabled: readField(config, 'enabled') ?? true,
    defaultEnabled: readField(config, 'defaultEnabled') ?? true,
    provider,
    maxMembers: boundedInteger('maxMembers', readField(config, 'maxMembers'), 16, 2, 64),
    maxConcurrentMembers: boundedInteger('maxConcurrentMembers', readField(config, 'maxConcurrentMembers'), 4, 1, 64),
    maxPostChars: boundedInteger('maxPostChars', readField(config, 'maxPostChars'), 500, 1, 4000),
    maxConclusionChars: boundedInteger('maxConclusionChars', readField(config, 'maxConclusionChars'), 64_000, 1, 1_000_000),
    ...(memberMaxTurns === undefined ? {} : { memberMaxTurns }),
    defaultWaitTimeoutSeconds,
    maxWaitTimeoutSeconds,
    boardRecentPosts: boundedInteger('boardRecentPosts', readField(config, 'boardRecentPosts'), 50, 1, 500),
    boardMaxBytes: boundedInteger('boardMaxBytes', readField(config, 'boardMaxBytes'), 8_192, 256, 1_048_576),
    boardWaitPosts: boundedInteger('boardWaitPosts', readField(config, 'boardWaitPosts'), 50, 1, 500),
    boardWaitMaxBytes: boundedInteger('boardWaitMaxBytes', readField(config, 'boardWaitMaxBytes'), 8_192, 256, 1_048_576),
    boardAggregateThreshold: boundedInteger('boardAggregateThreshold', readField(config, 'boardAggregateThreshold'), 80, 1, 100_000),
    boardAggregateBytes: boundedInteger('boardAggregateBytes', readField(config, 'boardAggregateBytes'), 4_096, 256, 1_048_576),
    boardPriorityPosts: boundedInteger('boardPriorityPosts', readField(config, 'boardPriorityPosts'), 20, 0, 500),
    boardDigestPinned: boundedInteger('boardDigestPinned', readField(config, 'boardDigestPinned'), 5, 0, 100),
    boardDigestTail: boundedInteger('boardDigestTail', readField(config, 'boardDigestTail'), 3, 0, 100),
    boardDigestBytes: boundedInteger('boardDigestBytes', readField(config, 'boardDigestBytes'), 4_096, 256, 1_048_576),
    digestEntryChars: boundedInteger('digestEntryChars', readField(config, 'digestEntryChars'), 120, 20, 2000),
    taskExcerptChars: boundedInteger('taskExcerptChars', readField(config, 'taskExcerptChars'), 80, 16, 2000),
    ...(defaultRole === undefined ? {} : { defaultRole }),
    ...(agentPreset === undefined ? {} : { agentPreset }),
    ...(maxDepth === undefined ? {} : { maxDepth }),
    maxOutputChars: boundedInteger('maxOutputChars', readField(config, 'maxOutputChars'), 16_000, 256, 1_000_000),
    maxSynthesisChars: boundedInteger('maxSynthesisChars', readField(config, 'maxSynthesisChars'), 32_000, 1, 1_000_000),
    synthesisEnabled: readField(config, 'synthesisEnabled') ?? true,
    systemPromptEnabled: readField(config, 'systemPromptEnabled') ?? true,
  }
}

/**
 * Re-read live configuration references into an existing resolved settings object.
 * @param target - the resolved object shared by the running plugin services.
 * @param config - loader configuration whose live references changed.
 * @throws {@link SwarmError} when the candidate values fail validation; the target is left unchanged then.
 */
export function updateResolvedConfig(target: ResolvedConfig, config: Config | PluginConfig): void {
  const next = resolveConfig(config)
  for (const key of Object.keys(target)) {
    if (!Object.prototype.hasOwnProperty.call(next, key)) Reflect.deleteProperty(target, key)
  }
  Object.assign(target, next)
}

function validateMaxDepth(value: number | 'provider-managed' | undefined): number | 'provider-managed' | undefined {
  if (value === undefined || value === 'provider-managed') return value
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new SwarmError('SWARM_CONFIG_INVALID', `swarm: maxDepth must be a non-negative integer or "provider-managed", got ${String(value)}`)
  }
  return value
}
