/** Host session projection, plugin-record writers, and recorder for Swarm UI state. @module @snnh/dsh-better-swarm/projection */
import { z } from 'zod';
import type { Context } from '@deepseek-ai/cordis';
import type { Session } from '@deepseek-ai/dsh-session';
import type { ProjectionDefinition } from '@deepseek-ai/dsh-session-projection';
import type { SwarmAuditEntry, SwarmOutcome, SwarmProjectionView, SwarmSynthesisSnapshot } from './swarm-types.ts';
import type { SwarmBoardPost, SwarmMemberRecord } from './board-types.ts';
import type { SwarmSynthesisOutcome } from './spawn-types.ts';
import type { SwarmSynthesisRecord } from './projection-types.ts';
/** zod schema for the Client-visible Swarm projection. */
export declare const swarmProjectionViewSchema: z.ZodType<SwarmProjectionView>;
/** Projection state stored for one Session. */
export interface SwarmProjectionState {
    readonly inheritedEventCount: number;
    readonly mode?: boolean;
    readonly swarms: readonly SwarmProjectionView['swarms'][number][];
    readonly failure?: string;
}
/**
 * Create the Swarm projection definition for one deployment default.
 * @param defaultEnabled - effective mode when a Session has no saved selection.
 * @returns projection definition carrying the wire view used by the Client.
 */
export declare function createSwarmProjection(defaultEnabled: boolean): Omit<ProjectionDefinition<'swarm', SwarmProjectionState>, 'wire'> & {
    wire: NonNullable<ProjectionDefinition<'swarm', SwarmProjectionState>['wire']>;
};
/** Observer used by the board service to mirror durable changes into the Session projection. */
export interface SwarmBoardObserver {
    postAdded?(swarmId: string, post: SwarmBoardPost): void;
    memberStarted?(swarmId: string, name: string, at: number): void;
    memberEnded?(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string, progress?: {
        readonly turns?: number;
        readonly toolsUsed?: number;
    }): void;
    queuedAborted?(swarmId: string, names: readonly string[], at: number, reason: string): void;
    memberProgress?(swarmId: string, name: string, turns: number, toolsUsed: number, at: number): void;
    auditAdded?(swarmId: string, entry: SwarmAuditEntry): void;
}
/** Writes best-effort plugin records that feed the Client Swarm projection. */
export declare class SwarmRecorder implements SwarmBoardObserver {
    private readonly ctx;
    private readonly sessions;
    /** @param ctx - plugin context used for warning logs. */
    constructor(ctx: Context);
    private warn;
    private write;
    /** Bind a live root Session for one swarm id. */
    attach(swarmId: string, session: Session): void;
    /** Write the board roster after the durable board record exists. */
    recordRoster(swarmId: string, createdAt: number, members: readonly SwarmMemberRecord[]): void;
    /** Write one member lifecycle transition. */
    private recordStatus;
    /** Mirror a post that reached the durable board. */
    postAdded(swarmId: string, post: SwarmBoardPost): void;
    /** Mirror a member start transition. */
    memberStarted(swarmId: string, name: string, at: number): void;
    /** Mirror a member terminal transition. */
    memberEnded(swarmId: string, name: string, status: 'completed' | 'failed' | 'aborted', at: number, reason?: string, progress?: {
        readonly turns?: number;
        readonly toolsUsed?: number;
    }): void;
    /** Mirror queued members that never started. */
    queuedAborted(swarmId: string, names: readonly string[], at: number, reason: string): void;
    /** Mirror one member progress update. */
    memberProgress(swarmId: string, name: string, turns: number, toolsUsed: number, at: number): void;
    /** Mirror one board audit entry (roster or lifecycle) into the projection. */
    auditAdded(_swarmId: string, _entry: SwarmAuditEntry): void;
    /** Write a synthesis phase update (running before the final ending). */
    recordSynthesis(swarmId: string, status: SwarmSynthesisSnapshot['status'], provider: string, model: string, at: number, extra?: Omit<SwarmSynthesisRecord, 'swarmId' | 'status' | 'provider' | 'model' | 'at'>): void;
    /** Write the final ending, digest, and synthesis, then release the Session binding. */
    recordEnd(swarmId: string, endedAt: number, outcome: SwarmOutcome, digest?: string, synthesis?: SwarmSynthesisOutcome): void;
}
//# sourceMappingURL=projection.d.ts.map