/** Browser-safe projection types and Session plugin-record declarations. @module @snnh/dsh-better-swarm/projection-types */
import type { SessionProjectionSummaryExcluded } from '@deepseek-ai/dsh-session-projection/types'
import type { SwarmMemberSnapshot, SwarmOutcome, SwarmPostSnapshot, SwarmProjectionView, SwarmSynthesisSnapshot } from './swarm-types.ts'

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
  }
}

declare module '@deepseek-ai/dsh-session-projection/types' {
  interface SessionProjectionMap {
    /** Client-viewable Swarm mode and boards for this Session. */
    swarm: SessionProjectionSummaryExcluded<SwarmProjectionView>
  }
}
