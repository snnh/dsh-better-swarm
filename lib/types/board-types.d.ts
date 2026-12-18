/** Durable board records and storage domain declaration. @module @snnh/dsh-swarm/board-types */
import { z } from 'zod';
import type { Domain } from '@deepseek-ai/dsh-storage-domain';
/** Collaboration kinds a member can attach to a board post. */
export declare const SWARM_BOARD_KINDS: readonly ['finding', 'question', 'request', 'blocker', 'progress', 'decision'];
/** Collaboration kind of one board post. */
export type SwarmBoardKind = (typeof SWARM_BOARD_KINDS)[number];
/** Member lifecycle state persisted with the board roster. */
export declare const SWARM_MEMBER_STATUSES: readonly ['queued', 'started', 'completed', 'failed', 'aborted'];
/** Lifecycle state of one swarm member. */
export type SwarmMemberStatus = (typeof SWARM_MEMBER_STATUSES)[number];
/** Post priority; high posts are marked in rendered output. */
export declare const SWARM_POST_PRIORITIES: readonly ['normal', 'high'];
/** Priority of one board post. */
export type SwarmPostPriority = (typeof SWARM_POST_PRIORITIES)[number];
/** Check whether a string names a declared collaboration kind. */
export declare function isSwarmBoardKind(value: string): value is SwarmBoardKind;
declare const memberSchema: z.ZodObject<{
    index: z.ZodNumber;
    name: z.ZodString;
    childId: z.ZodExactOptional<z.ZodString>;
    preset: z.ZodExactOptional<z.ZodString>;
    role: z.ZodExactOptional<z.ZodString>;
    provider: z.ZodString;
    model: z.ZodString;
    taskExcerpt: z.ZodString;
    status: z.ZodEnum<{
        aborted: "aborted";
        completed: "completed";
        failed: "failed";
        queued: "queued";
        started: "started";
    }>;
    startedAt: z.ZodExactOptional<z.ZodNumber>;
    endedAt: z.ZodExactOptional<z.ZodNumber>;
    reason: z.ZodExactOptional<z.ZodString>;
}, z.core.$strict>;
/** One roster entry and its durable lifecycle state. */
export type SwarmMemberRecord = z.infer<typeof memberSchema>;
declare const postSchema: z.ZodObject<{
    id: z.ZodString;
    seq: z.ZodNumber;
    ts: z.ZodString;
    from: z.ZodString;
    text: z.ZodString;
    kind: z.ZodEnum<{
        blocker: "blocker";
        decision: "decision";
        finding: "finding";
        progress: "progress";
        question: "question";
        request: "request";
    }>;
    to: z.ZodExactOptional<z.ZodString>;
    priority: z.ZodEnum<{
        high: "high";
        normal: "normal";
    }>;
    replyTo: z.ZodExactOptional<z.ZodString>;
}, z.core.$strict>;
/** One durable post on a swarm board. */
export type SwarmBoardPost = z.infer<typeof postSchema>;
declare const boardSchema: z.ZodObject<{
    id: z.ZodString;
    parentSessionId: z.ZodString;
    createdAt: z.ZodNumber;
    members: z.ZodArray<z.ZodObject<{
        index: z.ZodNumber;
        name: z.ZodString;
        childId: z.ZodExactOptional<z.ZodString>;
        preset: z.ZodExactOptional<z.ZodString>;
        role: z.ZodExactOptional<z.ZodString>;
        provider: z.ZodString;
        model: z.ZodString;
        taskExcerpt: z.ZodString;
        status: z.ZodEnum<{
            aborted: "aborted";
            completed: "completed";
            failed: "failed";
            queued: "queued";
            started: "started";
        }>;
        startedAt: z.ZodExactOptional<z.ZodNumber>;
        endedAt: z.ZodExactOptional<z.ZodNumber>;
        reason: z.ZodExactOptional<z.ZodString>;
    }, z.core.$strict>>;
    posts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        seq: z.ZodNumber;
        ts: z.ZodString;
        from: z.ZodString;
        text: z.ZodString;
        kind: z.ZodEnum<{
            blocker: "blocker";
            decision: "decision";
            finding: "finding";
            progress: "progress";
            question: "question";
            request: "request";
        }>;
        to: z.ZodExactOptional<z.ZodString>;
        priority: z.ZodEnum<{
            high: "high";
            normal: "normal";
        }>;
        replyTo: z.ZodExactOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** Full durable state of one swarm board. */
export type SwarmBoardRecord = z.infer<typeof boardSchema>;
/** Storage domain holding swarm board records by swarm id. */
export declare const swarmBoardDomain: {
    name: string;
    version: number;
    tables: {
        boards: import("@deepseek-ai/dsh-storage-domain").DomainTableSpec<string, {
            id: string;
            parentSessionId: string;
            createdAt: number;
            members: {
                index: number;
                name: string;
                childId?: string;
                preset?: string;
                role?: string;
                provider: string;
                model: string;
                taskExcerpt: string;
                status: "aborted" | "completed" | "failed" | "queued" | "started";
                startedAt?: number;
                endedAt?: number;
                reason?: string;
            }[];
            posts: {
                id: string;
                seq: number;
                ts: string;
                from: string;
                text: string;
                kind: "blocker" | "decision" | "finding" | "progress" | "question" | "request";
                to?: string;
                priority: "high" | "normal";
                replyTo?: string;
            }[];
        }>;
    };
};
/** Typed handle for the open swarm board domain. */
export type SwarmBoardDomain = Domain<typeof swarmBoardDomain>;
export {};
//# sourceMappingURL=board-types.d.ts.map