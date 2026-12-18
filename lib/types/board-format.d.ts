/** Model-facing rendering and mention matching for swarm board records. @module @snnh/dsh-better-swarm/board-format */
import type { SwarmBoardPost } from './board-types.ts';
import type { SwarmBoardRecord } from './board-types.ts';
/** Visible board content and derived roster state returned by a read. */
export interface BoardReadResult {
    readonly entries: readonly SwarmBoardPost[];
    readonly priority: readonly SwarmBoardPost[];
    readonly aggregated: readonly string[];
    readonly members: SwarmBoardRecord['members'];
    readonly offset: number;
    readonly total: number;
}
/** Render one durable post as a compact model-facing line. */
export declare function formatBoardPost(post: SwarmBoardPost): string;
/** Render a full board read for a member. */
export declare function formatBoardRead(read: BoardReadResult): string;
/** Render one wait result as compact model-facing text. */
export declare function formatBoardWait(value: {
    outcome: string;
    entries: readonly SwarmBoardPost[];
    offset: number;
    note?: string;
}): string;
/** Exact @mention match: a member name only counts when not part of a longer identifier. */
export declare function mentionsMember(text: string, member: string): boolean;
//# sourceMappingURL=board-format.d.ts.map