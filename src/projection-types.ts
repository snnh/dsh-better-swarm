/** Browser-safe projection types and Session plugin-record declarations. @module @snnh/dsh-better-swarm/projection-types */
import type { SessionProjectionSummaryExcluded } from '@deepseek-ai/dsh-session-projection/types'
import type { SwarmMemberSnapshot, SwarmOutcome, SwarmPostSnapshot, SwarmProjectionView, SwarmSynthesisSnapshot, SwarmTokenUsage } from './swarm-types.ts'

/** Saved per-session Swarm mode selection. */
export interface SwarmModeRecord {
  readonly enabled: boolean
}

/** Roster created when a swarm board is allocated. */
export interface SwarmRosterRecord {
  readonly swarmId: string
  readonly createdAt: number
  readonly members: readonly SwarmMemberSnapshot[]
}

/** Member lifecycle transition appended to the board projection. */
export interface SwarmStatusRecord {
  readonly swarmId: string
  readonly member: string
  readonly status: SwarmMemberSnapshot['status']
  readonly at: number
  readonly reason?: string
  readonly turns?: number
  readonly toolsUsed?: number
}

/** One board post appended to the projection. */
export interface SwarmPostRecord {
  readonly swarmId: string
  readonly post: SwarmPostSnapshot
}

/** Final swarm ending appended to the projection. */
export interface SwarmEndRecord {
  readonly swarmId: string
  readonly endedAt: number
  readonly outcome: SwarmOutcome
  readonly digest?: string
  readonly synthesis?: SwarmSynthesisSnapshot
}

/** Live member progress appended to the board projection. */
export interface SwarmProgressRecord {
  readonly swarmId: string
  readonly member: string
  readonly turns: number
  readonly toolsUsed: number
  readonly at: number
}

/** Synthesis phase update (running before the final ending). */
export interface SwarmSynthesisRecord {
  readonly swarmId: string
  readonly status: SwarmSynthesisSnapshot['status']
  readonly report?: string
  readonly truncated?: boolean
  readonly error?: string
  readonly role?: string
  readonly provider: string
  readonly model: string
  readonly turns?: number
  readonly usage?: SwarmTokenUsage
  readonly at: number
}

declare module '@deepseek-ai/dsh-session/types' {
  interface PluginRecordMap {
    /** Swarm tools on/off selection saved on a root Session. */
    'plugin:swarm/mode': SwarmModeRecord
    /** Swarm board roster; appended once when the board is created. */
    'plugin:swarm/roster': SwarmRosterRecord
    /** Swarm member lifecycle update. */
    'plugin:swarm/status': SwarmStatusRecord
    /** Swarm board post appended during collaboration. */
    'plugin:swarm/post': SwarmPostRecord
    /** Swarm ending with optional digest and synthesis output. */
    'plugin:swarm/end': SwarmEndRecord
    /** Swarm member progress (model steps and tools used). */
    'plugin:swarm/progress': SwarmProgressRecord
    /** Swarm synthesis phase update. */
    'plugin:swarm/synthesis': SwarmSynthesisRecord
  }
}

declare module '@deepseek-ai/dsh-session-projection/types' {
  interface SessionProjectionMap {
    /** Client-viewable Swarm mode and boards for this Session. */
    swarm: SessionProjectionSummaryExcluded<SwarmProjectionView>
  }
}
