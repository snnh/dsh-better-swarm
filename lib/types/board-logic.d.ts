/** Pure board read, digest, aggregation, and wait selection. @module @snnh/dsh-swarm/board-logic */
import type { ResolvedConfig } from './config.ts';
import type { BoardReadResult } from './board-format.ts';
import type { SwarmBoardKind, SwarmBoardPost, SwarmBoardRecord } from './board-types.ts';
/** Filters and viewer identity for one board read. */
export interface BoardReadOptions {
    readonly since?: number;
    readonly viewer?: string;
    readonly kind?: SwarmBoardKind;
    readonly from?: string;
    readonly to?: string;
    readonly mine?: boolean;
}
/** Outcome of one board-wait step. */
export type BoardWaitOutcome = 'hit' | 'timeout' | 'terminal';
/** Result of waiting for matching board activity. */
export interface BoardWaitResult {
    readonly outcome: BoardWaitOutcome;
    readonly entries: SwarmBoardPost[];
    readonly offset: number;
    readonly note?: string;
}
/** Wait selector and timeout fields. */
export interface BoardWaitOptions {
    readonly viewer: string;
    readonly from?: string;
    readonly toMe?: boolean;
    readonly any?: boolean;
    readonly since?: number;
    readonly timeoutSeconds?: number;
}
/**
 * Derive the visible board window from one durable record.
 * @param record - durable board state.
 * @param options - viewer, filters, and incremental offset.
 * @param config - resolved board limits.
 * @returns visible entries, priority entries, aggregated old broadcasts, roster, and offsets.
 */
export declare function readBoardState(record: SwarmBoardRecord, options: BoardReadOptions, config: ResolvedConfig): BoardReadResult;
/**
 * Build the broadcast-only board digest delivered to the orchestrator. Private posts are omitted.
 * @param record - durable board state.
 * @param config - resolved digest limits.
 * @returns the digest, or undefined when the board has no broadcast posts.
 */
export declare function digestBoardState(record: SwarmBoardRecord, config: ResolvedConfig): string | undefined;
/**
 * Select raw posts after an offset that wake one waiting member.
 * @param record - durable board state.
 * @param options - viewer and wait selector.
 * @returns matching posts from other members; terminal state is checked by the caller.
 */
export declare function findWaitHits(record: SwarmBoardRecord, options: BoardWaitOptions): SwarmBoardPost[];
//# sourceMappingURL=board-logic.d.ts.map