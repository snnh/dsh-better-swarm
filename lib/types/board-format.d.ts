/** Model-facing rendering and mention matching for swarm board records. @module @snnh/dsh-swarm/board-format */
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
/** Exact @mention match: a member name only counts when not part of a longer identifier. */
export declare function mentionsMember(text: string, member: string): boolean;
//# sourceMappingURL=board-format.d.ts.map