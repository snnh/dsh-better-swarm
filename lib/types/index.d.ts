/** Swarm plugin entry: durable board, session projection, orchestration, and model-facing tools. @module @snnh/dsh-better-swarm */
import type { Context } from '@deepseek-ai/cordis';
import type { Config as SwarmConfig, PluginConfig } from './config.ts';
/** Cordis plugin name. */
export declare const name = "swarm";
/** Services required before the swarm plugin activates. */
export declare const inject: string[];
export { Config } from './config.ts';
export type { ResolvedConfig } from './config.ts';
export { SwarmError } from './error.ts';
export type { SwarmErrorCode } from './error.ts';
/**
 * Mount the swarm plugin: open the durable board domain, register the Session projection and tools, and wire cancellation.
 * @param ctx - plugin context providing subagents, agents, tools, storage, and session projections.
 * @param config - loader configuration; defaults resolve through `resolveConfig`.
 * @returns resolution after the board domain is open, the projection is registered, and every tool is registered.
 */
export declare function apply(ctx: Context, config?: SwarmConfig | PluginConfig): Promise<void>;
//# sourceMappingURL=index.d.ts.map