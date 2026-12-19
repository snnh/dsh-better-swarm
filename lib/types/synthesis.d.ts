/** Optional no-tool synthesis call over the DSH LLM service. @module @snnh/dsh-better-swarm/synthesis */
import type { Context } from '@deepseek-ai/cordis';
import type { ResolvedRoute } from './routing.ts';
import type { SwarmTokenUsage } from './swarm-types.ts';
declare module '@deepseek-ai/dsh-llm/types' {
    interface LlmRequestPurposeMap {
        'swarm-synthesis': true;
    }
}
/** Result of one successful synthesis stream. */
export interface SynthesisReply {
    readonly report: string;
    readonly truncated: boolean;
    readonly turns: number;
    readonly usage: SwarmTokenUsage;
}
/**
 * Run one no-tool synthesis call, continuing truncated replies up to `maxTurns`.
 * @param ctx - plugin context providing the optional LLM runtime.
 * @param route - concrete synthesis route.
 * @param system - synthesis system prompt.
 * @param userText - member conclusions, task template, and board digest.
 * @param signal - cancellation.
 * @param maxChars - maximum characters kept from the report.
 * @param maxTurns - maximum model calls when replies hit the output limit; defaults to 1.
 * @returns report text and whether the model stopped at its output limit.
 */
export declare function runSynthesis(ctx: Context, route: ResolvedRoute, system: string, userText: string, signal: AbortSignal, maxChars: number, maxTurns?: number): Promise<SynthesisReply>;
//# sourceMappingURL=synthesis.d.ts.map