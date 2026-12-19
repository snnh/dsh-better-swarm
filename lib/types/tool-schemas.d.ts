/** Canonical tool output schemas and pure render helpers. @module @snnh/dsh-better-swarm/tool-schemas */
import type { ContentBlock } from '@deepseek-ai/dsh-llm';
import type { SwarmBoardPost, SwarmMemberRecord } from './board-types.ts';
import type { SpawnSwarmResult } from './spawn-types.ts';
export declare const POST_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly id: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly seq: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly ts: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly from: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly text: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly kind: {
            readonly type: 'string';
            readonly required: true;
            readonly enum: readonly ["finding", "question", "request", "blocker", "progress", "decision"];
        };
        readonly to: {
            readonly type: 'string';
        };
        readonly priority: {
            readonly type: 'string';
            readonly required: true;
            readonly enum: readonly ["normal", "high"];
        };
        readonly replyTo: {
            readonly type: 'string';
        };
    };
};
export declare const MEMBER_VIEW_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly index: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly name: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly preset: {
            readonly type: 'string';
        };
        readonly role: {
            readonly type: 'string';
        };
        readonly provider: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly model: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly taskExcerpt: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly status: {
            readonly type: 'string';
            readonly required: true;
            readonly enum: readonly ["queued", "started", "completed", "failed", "aborted"];
        };
        readonly reason: {
            readonly type: 'string';
        };
    };
};
export declare const BOARD_POST_OUTPUT_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly id: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly seq: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly ts: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly truncated: {
            readonly type: 'boolean';
            readonly required: true;
        };
        readonly delivered: {
            readonly type: 'boolean';
        };
        readonly deliveryError: {
            readonly type: 'string';
        };
    };
};
export declare const BOARD_READ_OUTPUT_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly entries: {
            readonly type: 'array';
            readonly required: true;
            readonly items: {
                readonly type: 'object';
                readonly additionalProperties: false;
                readonly properties: {
                    readonly id: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly seq: {
                        readonly type: 'integer';
                        readonly required: true;
                    };
                    readonly ts: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly from: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly text: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly kind: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["finding", "question", "request", "blocker", "progress", "decision"];
                    };
                    readonly to: {
                        readonly type: 'string';
                    };
                    readonly priority: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["normal", "high"];
                    };
                    readonly replyTo: {
                        readonly type: 'string';
                    };
                };
            };
        };
        readonly priority: {
            readonly type: 'array';
            readonly required: true;
            readonly items: {
                readonly type: 'object';
                readonly additionalProperties: false;
                readonly properties: {
                    readonly id: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly seq: {
                        readonly type: 'integer';
                        readonly required: true;
                    };
                    readonly ts: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly from: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly text: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly kind: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["finding", "question", "request", "blocker", "progress", "decision"];
                    };
                    readonly to: {
                        readonly type: 'string';
                    };
                    readonly priority: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["normal", "high"];
                    };
                    readonly replyTo: {
                        readonly type: 'string';
                    };
                };
            };
        };
        readonly aggregated: {
            readonly type: 'array';
            readonly required: true;
            readonly items: {
                readonly type: 'string';
            };
        };
        readonly members: {
            readonly type: 'array';
            readonly required: true;
            readonly items: {
                readonly type: 'object';
                readonly additionalProperties: false;
                readonly properties: {
                    readonly index: {
                        readonly type: 'integer';
                        readonly required: true;
                    };
                    readonly name: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly preset: {
                        readonly type: 'string';
                    };
                    readonly role: {
                        readonly type: 'string';
                    };
                    readonly provider: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly model: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly taskExcerpt: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly status: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["queued", "started", "completed", "failed", "aborted"];
                    };
                    readonly reason: {
                        readonly type: 'string';
                    };
                };
            };
        };
        readonly offset: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly total: {
            readonly type: 'integer';
            readonly required: true;
        };
    };
};
export declare const BOARD_WAIT_OUTPUT_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly outcome: {
            readonly type: 'string';
            readonly required: true;
            readonly enum: readonly ['hit', 'timeout', 'terminal'];
        };
        readonly entries: {
            readonly type: 'array';
            readonly required: true;
            readonly items: {
                readonly type: 'object';
                readonly additionalProperties: false;
                readonly properties: {
                    readonly id: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly seq: {
                        readonly type: 'integer';
                        readonly required: true;
                    };
                    readonly ts: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly from: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly text: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly kind: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["finding", "question", "request", "blocker", "progress", "decision"];
                    };
                    readonly to: {
                        readonly type: 'string';
                    };
                    readonly priority: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ["normal", "high"];
                    };
                    readonly replyTo: {
                        readonly type: 'string';
                    };
                };
            };
        };
        readonly offset: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly note: {
            readonly type: 'string';
        };
    };
};
export declare const SWARM_MEMBER_OUTCOME_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly index: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly name: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly status: {
            readonly type: 'string';
            readonly required: true;
            readonly enum: readonly ['completed', 'failed', 'aborted'];
        };
        readonly childId: {
            readonly type: 'string';
        };
        readonly role: {
            readonly type: 'string';
        };
        readonly provider: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly model: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly stopReason: {
            readonly type: 'string';
        };
        readonly error: {
            readonly type: 'string';
        };
        readonly conclusion: {
            readonly type: 'string';
        };
        readonly conclusionTruncated: {
            readonly type: 'boolean';
        };
        readonly turns: {
            readonly type: 'integer';
        };
        readonly toolsUsed: {
            readonly type: 'integer';
        };
    };
};
export declare const SWARM_SYNTHESIS_OUTCOME_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly status: {
            readonly type: 'string';
            readonly required: true;
            readonly enum: readonly ['completed', 'failed'];
        };
        readonly report: {
            readonly type: 'string';
        };
        readonly truncated: {
            readonly type: 'boolean';
        };
        readonly error: {
            readonly type: 'string';
        };
        readonly role: {
            readonly type: 'string';
        };
        readonly provider: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly model: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly turns: {
            readonly type: 'integer';
        };
        readonly usage: {
            readonly type: 'object';
            readonly additionalProperties: false;
            readonly properties: {
                readonly inputTokens: {
                    readonly type: 'integer';
                    readonly required: true;
                };
                readonly outputTokens: {
                    readonly type: 'integer';
                    readonly required: true;
                };
                readonly totalTokens: {
                    readonly type: 'integer';
                };
                readonly cacheReadTokens: {
                    readonly type: 'integer';
                };
                readonly cacheWriteTokens: {
                    readonly type: 'integer';
                };
                readonly reasoningTokens: {
                    readonly type: 'integer';
                };
            };
        };
    };
};
export declare const SPAWN_SWARM_OUTPUT_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly properties: {
        readonly swarmId: {
            readonly type: 'string';
            readonly required: true;
        };
        readonly total: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly succeeded: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly failed: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly aborted: {
            readonly type: 'integer';
            readonly required: true;
        };
        readonly members: {
            readonly type: 'array';
            readonly required: true;
            readonly items: {
                readonly type: 'object';
                readonly additionalProperties: false;
                readonly properties: {
                    readonly index: {
                        readonly type: 'integer';
                        readonly required: true;
                    };
                    readonly name: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly status: {
                        readonly type: 'string';
                        readonly required: true;
                        readonly enum: readonly ['completed', 'failed', 'aborted'];
                    };
                    readonly childId: {
                        readonly type: 'string';
                    };
                    readonly role: {
                        readonly type: 'string';
                    };
                    readonly provider: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly model: {
                        readonly type: 'string';
                        readonly required: true;
                    };
                    readonly stopReason: {
                        readonly type: 'string';
                    };
                    readonly error: {
                        readonly type: 'string';
                    };
                    readonly conclusion: {
                        readonly type: 'string';
                    };
                    readonly conclusionTruncated: {
                        readonly type: 'boolean';
                    };
                    readonly turns: {
                        readonly type: 'integer';
                    };
                    readonly toolsUsed: {
                        readonly type: 'integer';
                    };
                };
            };
        };
        readonly boardDigest: {
            readonly type: 'string';
        };
        readonly synthesis: {
            readonly type: 'object';
            readonly additionalProperties: false;
            readonly properties: {
                readonly status: {
                    readonly type: 'string';
                    readonly required: true;
                    readonly enum: readonly ['completed', 'failed'];
                };
                readonly report: {
                    readonly type: 'string';
                };
                readonly truncated: {
                    readonly type: 'boolean';
                };
                readonly error: {
                    readonly type: 'string';
                };
                readonly role: {
                    readonly type: 'string';
                };
                readonly provider: {
                    readonly type: 'string';
                    readonly required: true;
                };
                readonly model: {
                    readonly type: 'string';
                    readonly required: true;
                };
                readonly turns: {
                    readonly type: 'integer';
                };
                readonly usage: {
                    readonly type: 'object';
                    readonly additionalProperties: false;
                    readonly properties: {
                        readonly inputTokens: {
                            readonly type: 'integer';
                            readonly required: true;
                        };
                        readonly outputTokens: {
                            readonly type: 'integer';
                            readonly required: true;
                        };
                        readonly totalTokens: {
                            readonly type: 'integer';
                        };
                        readonly cacheReadTokens: {
                            readonly type: 'integer';
                        };
                        readonly cacheWriteTokens: {
                            readonly type: 'integer';
                        };
                        readonly reasoningTokens: {
                            readonly type: 'integer';
                        };
                    };
                };
            };
        };
    };
};
/** Project one stored member record to the compact tool read view. */
export declare function toMemberView(member: SwarmMemberRecord): {
    index: number;
    name: string;
    preset?: string;
    role?: string;
    provider: string;
    model: string;
    taskExcerpt: string;
    status: "aborted" | "completed" | "failed" | "queued" | "started";
    reason?: string;
};
/** Render one post confirmation for the member. */
export declare function renderBoardPost(value: {
    id: string;
    seq: number;
    truncated: boolean;
    delivered?: boolean;
    deliveryError?: string;
}, maxPostChars: number): ContentBlock[];
/** Render a hit/timeout/terminal wait outcome. */
export declare function renderBoardWait(value: {
    outcome: string;
    entries: readonly SwarmBoardPost[];
    offset: number;
    note?: string;
}): ContentBlock[];
/**
 * Bound one spawn result so its rendered output and flexible text fields fit the configured character budget.
 * @param value - canonical spawn result before bounding.
 * @param maxOutputChars - maximum characters in the rendered result.
 * @returns the result with oversized conclusions, digest, synthesis, and errors clipped and marked.
 */
export declare function boundSpawnResult(value: SpawnSwarmResult, maxOutputChars: number): SpawnSwarmResult;
/** Render the final spawn result with conclusions, digest, and synthesis within the configured output budget. */
export declare function renderSpawnSwarm(value: SpawnSwarmResult, maxOutputChars: number): ContentBlock[];
/** Compact persisted result metadata used by the Client Swarm tool card within the output budget. */
export declare function swarmPresentationMeta(value: SpawnSwarmResult, maxOutputChars: number): {
    version: 1;
    swarmId: string;
    total: number;
    succeeded: number;
    failed: number;
    aborted: number;
    members: {
        index: number;
        name: string;
        status: "aborted" | "completed" | "failed";
        role?: string;
        provider: string;
        model: string;
        error?: string;
        conclusion?: string;
        conclusionTruncated?: boolean;
        turns?: number;
        toolsUsed?: number;
    }[];
    boardDigest?: string;
    synthesis?: {
        status: "completed" | "failed";
        report?: string;
        truncated?: boolean;
        error?: string;
        role?: string;
        provider: string;
        model: string;
        turns?: number;
        usage?: import("./swarm-types.ts").SwarmTokenUsage;
    };
};
//# sourceMappingURL=tool-schemas.d.ts.map