/** Member and synthesis route resolution over DSH model roles and delegation policy. @module @snnh/dsh-better-swarm/routing */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent, AgentOptions } from '@deepseek-ai/dsh-agent';
import { ReasoningEffortId } from '@deepseek-ai/dsh-llm';
import type { ResolvedConfig } from './config.ts';
/** Model route fields accepted by swarm members and the synthesis round. */
export interface RouteRequest {
    readonly role?: string;
    readonly provider?: string;
    readonly model?: string;
    readonly reasoning_effort?: string;
}
/** Concrete route chosen for one member or synthesis round. */
export interface ResolvedRoute {
    readonly provider: string;
    readonly model: string;
    readonly reasoningEffort?: ReasoningEffortId;
    readonly role?: string;
}
/** Member route resolution including the child agent options to pass at startup. */
export interface MemberRoute {
    readonly route: ResolvedRoute;
    readonly agentOptions?: AgentOptions;
}
/**
 * Resolve one member route from call/item fields, the configured default role, or parent inheritance.
 * @param ctx - plugin context with optional LLM, role, and selection services.
 * @param parent - calling agent whose route and options are inherited when no route is requested.
 * @param request - merged call/item route fields.
 * @param config - resolved plugin settings carrying `defaultRole`.
 * @param signal - validation cancellation.
 * @returns the effective route and child options when selection overrides parent inheritance.
 */
export declare function resolveMemberRoute(ctx: Context, parent: Agent, request: RouteRequest, config: ResolvedConfig, signal: AbortSignal): Promise<MemberRoute>;
/**
 * Resolve the optional no-tool synthesis route. Omitted fields use the parent route.
 * @param ctx - plugin context with optional LLM, role, and selection services.
 * @param parent - calling agent whose route is inherited when synthesis names none.
 * @param request - synthesis route fields.
 * @param signal - validation cancellation.
 * @returns the concrete synthesis route.
 */
export declare function resolveSynthesisRoute(ctx: Context, parent: Agent, request: RouteRequest, signal: AbortSignal): Promise<ResolvedRoute>;
//# sourceMappingURL=routing.d.ts.map