/** Browser-safe swarm vocabulary shared by Host projections and Client UI. @module @snnh/dsh-better-swarm/swarm-types */
/** Collaboration kinds a member can attach to a board post. */
export const SWARM_BOARD_KINDS = ['finding', 'question', 'request', 'blocker', 'progress', 'decision'];
/** Member lifecycle state persisted with the board roster and projection. */
export const SWARM_MEMBER_STATUSES = ['queued', 'started', 'completed', 'failed', 'aborted'];
/** Post priority; high posts are marked in rendered output. */
export const SWARM_POST_PRIORITIES = ['normal', 'high'];
/** Audit entry kinds recorded for one board's lifecycle. */
export const SWARM_AUDIT_KINDS = ['roster', 'lifecycle'];
/** Board lifecycle events recorded in the audit trail. */
export const SWARM_AUDIT_EVENTS = ['roster', 'started', 'completed', 'failed', 'aborted'];
/** Check whether a string names a declared collaboration kind. */
export function isSwarmBoardKind(value) {
    return SWARM_BOARD_KINDS.includes(value);
}
//# sourceMappingURL=swarm-types.js.map