/** Browser-safe swarm vocabulary shared by Host projections and Client UI. @module @snnh/dsh-better-swarm/swarm-types */
/** Collaboration kinds a member can attach to a board post. */
export declare const SWARM_BOARD_KINDS: readonly ['finding', 'question', 'request', 'blocker', 'progress', 'decision'];
/** Collaboration kind of one board post. */
export type SwarmBoardKind = (typeof SWARM_BOARD_KINDS)[number];
/** Member lifecycle state persisted with the board roster and projection. */
export declare const SWARM_MEMBER_STATUSES: readonly ['queued', 'started', 'completed', 'failed', 'aborted'];
/** Lifecycle state of one swarm member. */
export type SwarmMemberStatus = (typeof SWARM_MEMBER_STATUSES)[number];
/** Post priority; high posts are marked in rendered output. */
export declare const SWARM_POST_PRIORITIES: readonly ['normal', 'high'];
/** Priority of one board post. */
export type SwarmPostPriority = (typeof SWARM_POST_PRIORITIES)[number];
/** Check whether a string names a declared collaboration kind. */
export declare function isSwarmBoardKind(value: string): value is SwarmBoardKind;
/** One member as shown in the Client projection. */
export interface SwarmMemberSnapshot {
    readonly index: number;
    readonly name: string;
    readonly childId?: string;
    readonly preset?: string;
    readonly role?: string;
    readonly provider: string;
    readonly model: string;
    readonly taskExcerpt: string;
    readonly status: SwarmMemberStatus;
    readonly startedAt?: number;
    readonly endedAt?: number;
    readonly reason?: string;
}
/** One board post as shown in the Client projection. */
export interface SwarmPostSnapshot {
    readonly id: string;
    readonly seq: number;
    readonly ts: string;
    readonly from: string;
    readonly text: string;
    readonly kind: SwarmBoardKind;
    readonly to?: string;
    readonly priority: SwarmPostPriority;
    readonly replyTo?: string;
}
/** Optional synthesis outcome as shown in the Client projection. */
export interface SwarmSynthesisSnapshot {
    readonly status: 'completed' | 'failed';
    readonly report?: string;
    readonly truncated?: boolean;
    readonly error?: string;
    readonly role?: string;
    readonly provider: string;
    readonly model: string;
}
/** Final swarm ending recorded in the Client projection. */
export type SwarmOutcome = 'completed' | 'failed' | 'aborted';
/** One swarm board as shown in the Client projection. */
export interface SwarmBoardSnapshot {
    readonly id: string;
    readonly createdAt: number;
    readonly updatedAt: number;
    readonly members: readonly SwarmMemberSnapshot[];
    readonly posts: readonly SwarmPostSnapshot[];
    readonly digest?: string;
    readonly synthesis?: SwarmSynthesisSnapshot;
    readonly endedAt?: number;
    readonly outcome?: SwarmOutcome;
}
/** Client-visible Swarm projection for one Session. */
export interface SwarmProjectionView {
    readonly mode: boolean;
    readonly swarms: readonly SwarmBoardSnapshot[];
    readonly failure?: string;
}
//# sourceMappingURL=swarm-types.d.ts.map