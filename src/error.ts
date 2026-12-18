/** Typed failures owned by the swarm plugin. @module @snnh/dsh-better-swarm/error */
import { HarnessError } from '@deepseek-ai/dsh-error'

/** Stable machine-routable failure codes for swarm operations. */
export type SwarmErrorCode =
  | 'SWARM_CONFIG_INVALID'
  | 'SWARM_PROVIDER_UNSUPPORTED'
  | 'SWARM_DISABLED'
  | 'SWARM_ROLE_UNAVAILABLE'
  | 'SWARM_ROUTE_NOT_ALLOWED'
  | 'SWARM_BOARD_NOT_FOUND'
  | 'SWARM_BOARD_UNAVAILABLE'
  | 'SWARM_BOARD_QUARANTINED'
  | 'SWARM_BOARD_WRITE_FAILED'
  | 'SWARM_ALL_FAILED'
  | 'SWARM_SYNTHESIS_FAILED'

/** Error raised for expected swarm configuration, routing, storage, or synthesis failures. */
export class SwarmError extends HarnessError {
  override readonly code: SwarmErrorCode

  /**
   * @param code - stable failure code.
   * @param message - actionable explanation for the caller or operator.
   * @param options - optional cause chaining.
   */
  constructor(code: SwarmErrorCode, message: string, options?: ErrorOptions) {
    super(message, code, options)
    this.code = code
  }
}

/** Cancellation error normalized to the tool registry's `AbortError` / `ABORTED` identity. */
export class SwarmAbortError extends HarnessError {
  override readonly code = 'ABORTED'

  /**
   * @param message - readable cancellation detail.
   * @param options - optional cause chaining.
   */
  constructor(message: string, options?: ErrorOptions) {
    super(message, 'ABORTED', options)
    this.name = 'AbortError'
  }
}
