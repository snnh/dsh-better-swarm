/** Defensive parsers for raw Swarm tool arguments and persisted result metadata. @module @snnh/dsh-better-swarm/client/card-model */
import type { StartedToolCallViewProps } from '@deepseek-ai/dsh-client-ui-tool/client'

/** One item shown in the Swarm card. */
export interface SwarmCardItem {
  readonly task: string
  readonly name?: string
  readonly role?: string
  readonly agentPreset?: string
  readonly provider?: string
  readonly model?: string
}

/** Parsed spawn_swarm call arguments. */
export interface SwarmCardArgs {
  readonly template: string
  readonly items: readonly SwarmCardItem[]
}

/** Parsed member result metadata. */
export interface SwarmCardMetaMember {
  readonly index: number
  readonly name: string
  readonly status: 'completed' | 'failed' | 'aborted'
  readonly role?: string
  readonly provider: string
  readonly model: string
  readonly error?: string
  readonly conclusion?: string
  readonly conclusionTruncated?: boolean
  readonly turns?: number
  readonly toolsUsed?: number
}

/** Parsed synthesis result metadata. */
export interface SwarmCardMetaSynthesis {
  readonly status: 'completed' | 'failed'
  readonly report?: string
  readonly truncated?: boolean
  readonly error?: string
  readonly role?: string
  readonly provider: string
  readonly model: string
  readonly turns?: number
  readonly usage?: { readonly inputTokens: number; readonly outputTokens: number }
}

/** Parsed spawn_swarm presentation metadata. */
export interface SwarmCardMeta {
  readonly swarmId: string
  readonly total: number
  readonly succeeded: number
  readonly failed: number
  readonly aborted: number
  readonly members: readonly SwarmCardMetaMember[]
  readonly boardDigest?: string
  readonly synthesis?: SwarmCardMetaSynthesis
}

function recordOf(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/**
 * Parse raw spawn_swarm tool arguments; returns undefined while incomplete or malformed.
 * @param raw - raw JSON call arguments.
 * @returns normalized template and items when valid.
 */
export function parseSwarmArgs(raw: string | undefined): SwarmCardArgs | undefined {
  if (raw === undefined || raw.length === 0) return undefined
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch (_incompleteArgs) {
    // Streaming can expose a truncated JSON prefix; callers show the preparing/running summary.
    return undefined
  }
  const record = recordOf(value)
  if (record === undefined || typeof record.prompt_template !== 'string' || !Array.isArray(record.items)) return undefined
  const items: SwarmCardItem[] = []
  for (const rawItem of record.items) {
    if (typeof rawItem === 'string') { items.push({ task: rawItem }); continue }
    const item = recordOf(rawItem)
    if (item === undefined || typeof item.task !== 'string') return undefined
    const name = optionalString(item, 'name')
    const role = optionalString(item, 'role')
    const agentPreset = optionalString(item, 'agent_preset')
    const provider = optionalString(item, 'provider')
    const model = optionalString(item, 'model')
    items.push({
      task: item.task,
      ...(name === undefined ? {} : { name }),
      ...(role === undefined ? {} : { role }),
      ...(agentPreset === undefined ? {} : { agentPreset }),
      ...(provider === undefined ? {} : { provider }),
      ...(model === undefined ? {} : { model }),
    })
  }
  return { template: record.prompt_template, items }
}

function parseMember(value: unknown): SwarmCardMetaMember | undefined {
  const record = recordOf(value)
  if (record === undefined) return undefined
  if (typeof record.index !== 'number' || typeof record.name !== 'string') return undefined
  if (record.status !== 'completed' && record.status !== 'failed' && record.status !== 'aborted') return undefined
  if (typeof record.provider !== 'string' || typeof record.model !== 'string') return undefined
  const role = optionalString(record, 'role')
  const error = optionalString(record, 'error')
  const conclusion = optionalString(record, 'conclusion')
  const conclusionTruncated = record.conclusionTruncated === true
  const turns = typeof record.turns === 'number' ? record.turns : undefined
  const toolsUsed = typeof record.toolsUsed === 'number' ? record.toolsUsed : undefined
  return {
    index: record.index,
    name: record.name,
    status: record.status,
    ...(role === undefined ? {} : { role }),
    provider: record.provider,
    model: record.model,
    ...(error === undefined ? {} : { error }),
    ...(conclusion === undefined ? {} : { conclusion }),
    ...(conclusionTruncated ? { conclusionTruncated: true } : {}),
    ...(turns === undefined ? {} : { turns }),
    ...(toolsUsed === undefined ? {} : { toolsUsed }),
  }
}

function parseSynthesis(value: unknown): SwarmCardMetaSynthesis | undefined {
  const record = recordOf(value)
  if (record === undefined) return undefined
  if (record.status !== 'completed' && record.status !== 'failed') return undefined
  if (typeof record.provider !== 'string' || typeof record.model !== 'string') return undefined
  const report = optionalString(record, 'report')
  const error = optionalString(record, 'error')
  const role = optionalString(record, 'role')
  const turns = typeof record.turns === 'number' ? record.turns : undefined
  const rawUsage = recordOf(record.usage)
  const usage = rawUsage !== undefined && typeof rawUsage.inputTokens === 'number' && typeof rawUsage.outputTokens === 'number'
    ? { inputTokens: rawUsage.inputTokens, outputTokens: rawUsage.outputTokens }
    : undefined
  return {
    status: record.status,
    ...(report === undefined ? {} : { report }),
    ...(record.truncated === true ? { truncated: true } : {}),
    ...(error === undefined ? {} : { error }),
    ...(role === undefined ? {} : { role }),
    provider: record.provider,
    model: record.model,
    ...(turns === undefined ? {} : { turns }),
    ...(usage === undefined ? {} : { usage }),
  }
}

/**
 * Parse persisted spawn_swarm result metadata; malformed metadata falls back to generic output.
 * @param meta - unvalidated tool-result metadata.
 * @returns normalized result metadata when valid.
 */
export function parseSwarmMeta(meta: unknown): SwarmCardMeta | undefined {
  const record = recordOf(meta)
  if (record === undefined || record.version !== 1 || typeof record.swarmId !== 'string') return undefined
  if (typeof record.total !== 'number' || typeof record.succeeded !== 'number' || typeof record.failed !== 'number' || typeof record.aborted !== 'number') return undefined
  if (!Array.isArray(record.members)) return undefined
  const members: SwarmCardMetaMember[] = []
  for (const rawMember of record.members) {
    const member = parseMember(rawMember)
    if (member === undefined) return undefined
    members.push(member)
  }
  const boardDigest = optionalString(record, 'boardDigest')
  const synthesis = record.synthesis === undefined ? undefined : parseSynthesis(record.synthesis)
  if (record.synthesis !== undefined && synthesis === undefined) return undefined
  return {
    swarmId: record.swarmId,
    total: record.total,
    succeeded: record.succeeded,
    failed: record.failed,
    aborted: record.aborted,
    members,
    ...(boardDigest === undefined ? {} : { boardDigest }),
    ...(synthesis === undefined ? {} : { synthesis }),
  }
}

/**
 * Whether persisted result metadata marks a settled call as stopped.
 * @param meta - unvalidated tool-result metadata.
 * @returns true when metadata carries a boolean `stopped: true` flag.
 */
export function isStoppedMeta(meta: unknown): boolean {
  return typeof meta === 'object' && meta !== null && !Array.isArray(meta)
    && (meta as Record<string, unknown>).stopped === true
}

/**
 * Flatten a settled tool result's content blocks to display text: text blocks
 * verbatim and other blocks as pretty JSON. Empty failure content falls back
 * to the structured error's `name: code` line.
 * @param block - a running or settled tool call block.
 * @returns flattened text, or null when the block is unsettled or has no content.
 */
export function resultText(block: StartedToolCallViewProps['block']): string | null {
  if (!('kind' in block)) return null
  const parts: string[] = []
  for (const item of block.content) {
    parts.push(item.type === 'text' ? item.text : JSON.stringify(item, null, 2))
  }
  if (parts.length === 0 && block.error !== undefined) parts.push(`${block.error.name}: ${block.error.code}`)
  const text = parts.reduce((joined, part, index) => joined + (index === 0 || joined.endsWith('\n') ? '' : '\n') + part, '')
  return text.length > 0 ? text : null
}

/**
 * Return the first line of a display string.
 * @param text - display text.
 * @returns text up to the first newline.
 */
export function firstLine(text: string): string {
  const newline = text.indexOf('\n')
  return newline === -1 ? text : text.slice(0, newline)
}
