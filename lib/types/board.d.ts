/** Durable board service over the storage domain, with wait notifications. @module @snnh/dsh-better-swarm/board */
import type { ResolvedConfig } from './config.ts';
import type { BoardReadOptions, BoardWaitOptions, BoardWaitResult } from './board-logic.ts';
import type { BoardReadResult } from './board-format.ts';
import type { SwarmBoardDomain, SwarmBoardKind, SwarmBoardPost, SwarmBoardRecord, SwarmPostPriority } from './board-types.ts';
import type { SwarmBoardObserver } from './projection.ts';
/** New post fields accepted by the board service. */
export interface BoardPostInput {
    readonly text: string;
    readonly kind: SwarmBoardKind;
    readonly to?: string;
    readonly priority: SwarmPostPriority;
    readonly replyTo?: string;
}
/** Details of one committed post. */
export interface BoardPostReceipt {
    readonly id: string;
    readonly seq: number;
    readonly ts: string;
    readonly truncated: boolean;
    readonly post: SwarmBoardPost;
}
/** Durable board operations with an in-process change notification for waits. */
export declare class SwarmBoardService {
    private readonly config;
    private readonly observer?;
    private readonly boards;
    private readonly waiters;
    /**
     * @param domain - open board storage domain.
     * @param config - resolved board limits.
     */
    constructor(domain: SwarmBoardDomain, config: ResolvedConfig, observer?: SwarmBoardObserver | undefined);
    private write;
    private notify;
    /** Persist a new board before any member starts. */
    createBoard(record: SwarmBoardRecord): Promise<SwarmBoardRecord>;
    /** Read one board, or undefined when it is not stored. */
    getBoard(id: string): SwarmBoardRecord | undefined;
    /** Read one board or fail with `SWARM_BOARD_NOT_FOUND`. */
    requireBoard(id: string): SwarmBoardRecord;
    /** Append one validated member post. */
    appendPost(swarmId: string, from: string, input: BoardPostInput): Promise<BoardPostReceipt>;
    /** Mark a queued member started. */
    markMemberStarted(swarmId: string, name: string, at: number): Promise<void>;
    /** Mark a running member terminal. */
    markMemberEnded(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string, progress?: {
        readonly turns?: number;
        readonly toolsUsed?: number;
    }): Promise<void>;
    /** Persist monotonic per-member progress (model steps and tools used). */
    updateMemberProgress(swarmId: string, name: string, progress: {
        readonly turns: number;
        readonly toolsUsed: number;
    }, at: number): Promise<void>;
    /** Mark every still-queued member aborted so waiters observe a terminal roster. */
    abortQueuedMembers(swarmId: string, at: number, reason: string): Promise<void>;
    /** Read the current visible board for one viewer or for the orchestrator digest. */
    read(swarmId: string, options?: BoardReadOptions): BoardReadResult;
    /** Build the broadcast-only digest returned with the spawn result. */
    digest(swarmId: string): string | undefined;
    /** Wait for the next board mutation, timeout, or cancellation. */
    waitForChange(signal: AbortSignal, timeoutMs: number): Promise<'changed' | 'timeout' | 'aborted'>;
    /**
     * Wait until a matching post, timeout, cancellation, or a watched member terminal state.
     * @param swarmId - board id.
     * @param options - viewer, wait selector, offset, and timeout.
     * @param signal - cancellation.
     * @returns the wait outcome with matching posts and the latest board offset.
     */
    wait(swarmId: string, options: BoardWaitOptions, signal: AbortSignal): Promise<BoardWaitResult>;
}
//# sourceMappingURL=board.d.ts.map