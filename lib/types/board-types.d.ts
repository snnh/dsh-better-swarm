/** Durable board records and storage domain declaration. @module @snnh/dsh-better-swarm/board-types */
import { z } from 'zod';
import type { Domain } from '@deepseek-ai/dsh-storage-domain';
export { SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES, isSwarmBoardKind } from './swarm-types.ts';
export type { SwarmBoardKind, SwarmMemberStatus, SwarmPostPriority } from './swarm-types.ts';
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
//# sourceMappingURL=board-types.d.ts.map