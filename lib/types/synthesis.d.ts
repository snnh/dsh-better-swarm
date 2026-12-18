/** Optional no-tool synthesis call over the DSH LLM service. @module @snnh/dsh-better-swarm/synthesis */
import type { Context } from '@deepseek-ai/cordis';
import type { ResolvedRoute } from './routing.ts';
declare module '@deepseek-ai/dsh-llm/types' {
    interface LlmRequestPurposeMap {
        'swarm-synthesis': true;
    }
}
/** Result of one successful synthesis stream. */
export interface SynthesisReply {
    readonly report: string;
    readonly truncated: boolean;
}
/**
 * Run one no-tool synthesis call and collect its visible text.
 * @param ctx - plugin context providing the optional LLM runtime.
 * @param route - concrete synthesis route.
 * @param system - synthesis system prompt.
 * @param userText - member conclusions, task template, and board digest.
 * @param signal - cancellation.
 * @param maxChars - maximum characters kept from the report.
 * @returns report text and whether the model stopped at its output limit.
 */
export declare function runSynthesis(ctx: Context, route: ResolvedRoute, system: string, userText: string, signal: AbortSignal, maxChars: number): Promise<SynthesisReply>;
//# sourceMappingURL=synthesis.d.ts.map