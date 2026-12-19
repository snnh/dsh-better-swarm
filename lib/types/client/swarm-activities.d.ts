/** Pure Client projections for the Session panel Swarm activity. @module @snnh/dsh-better-swarm/client/swarm-activities */
import type { SessionPanelActivityItem } from '@deepseek-ai/dsh-client-ui-session-panel/client';
import type { SwarmAuditEntry, SwarmBoardSnapshot, SwarmProjectionView } from '../swarm-types.ts';
import type { SwarmKey } from './locales.ts';
/** Translator bound to the Swarm dictionary. */
export type SwarmTranslate = (key: SwarmKey, params?: Record<string, string | number>) => string;
/** Short display id for one swarm. */
export declare function shortSwarmId(id: string): string;
/** Truncate a display string with a single ellipsis. */
export declare function clipText(text: string, limit: number): string;
/** Localized member status label; unknown persisted statuses fall back to localized "unknown". */
export declare function memberStatusLabel(status: string, t: SwarmTranslate): string;
/** Localized post kind label. */
export declare function postKindLabel(kind: string, t: SwarmTranslate): string;
/** Localized audit event label, with the member when one is recorded. */
export declare function auditEventLabel(entry: SwarmAuditEntry, t: SwarmTranslate): string;
/** Derive one board activity status from member states and its ending. */
export declare function boardActivityStatus(board: SwarmBoardSnapshot): 'running' | 'done' | 'failed' | 'canceled' | 'inactive';
/** Build one localized summary fragment for a board. */
export declare function boardSummary(board: SwarmBoardSnapshot, t: SwarmTranslate): string;
/**
 * Project one Session's Swarm view into Session panel activity items.
 * @param view - client projection value, or undefined when not yet loaded.
 * @param t - Swarm locale translator.
 * @returns one item per board plus an optional projection-failure item.
 */
export declare function swarmActivities(view: SwarmProjectionView | undefined, t: SwarmTranslate): SessionPanelActivityItem[];
//# sourceMappingURL=swarm-activities.d.ts.map