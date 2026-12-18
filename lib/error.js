/** Typed failures owned by the swarm plugin. @module @snnh/dsh-better-swarm/error */
import { HarnessError } from '@deepseek-ai/dsh-error';
/** Error raised for expected swarm configuration, routing, storage, or synthesis failures. */
export class SwarmError extends HarnessError {
    code;
    /**
     * @param code - stable failure code.
     * @param message - actionable explanation for the caller or operator.
     * @param options - optional cause chaining.
     */
    constructor(code, message, options) {
        super(message, code, options);
        this.code = code;
    }
}
/** Cancellation error normalized to the tool registry's `AbortError` / `ABORTED` identity. */
export class SwarmAbortError extends HarnessError {
    code = 'ABORTED';
    /**
     * @param message - readable cancellation detail.
     * @param options - optional cause chaining.
     */
    constructor(message, options) {
        super(message, 'ABORTED', options);
        this.name = 'AbortError';
    }
}
//# sourceMappingURL=error.js.map