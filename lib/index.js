import { resolveConfig } from './config.js';
import { swarmBoardDomain } from './board-types.js';
import { SwarmBoardService } from './board.js';
import { SwarmMembership } from './membership.js';
import { SwarmRuntime } from './runtime.js';
import { SwarmEngine } from './swarm.js';
import { registerSwarmTools } from './tools.js';
/** Cordis plugin name. */
export const name = 'swarm';
/** Services required before the swarm plugin activates. */
export const inject = ['subagents', 'agents', 'tools', 'storageDomain'];
export { Config } from './config.js';
export { SwarmError } from './error.js';
/**
 * Mount the swarm plugin: open the durable board domain, register tools, and wire cancellation.
 * @param ctx - plugin context providing subagents, agents, tools, and storage.
 * @param config - loader configuration; defaults resolve through `resolveConfig`.
 * @returns resolution after the board domain is open and every tool is registered.
 */
export async function apply(ctx, config = {}) {
    const settings = resolveConfig(config);
    if (!settings.enabled)
        return;
    const runtime = new SwarmRuntime();
    let domain;
    ctx.effect(() => async () => {
        await runtime.dispose();
        if (domain !== undefined)
            await domain.close();
    }, 'swarm.runtime');
    domain = await ctx.storageDomain.open(swarmBoardDomain);
    if (ctx.fiber.uid === null) {
        await domain.close();
        return;
    }
    const board = new SwarmBoardService(domain, settings);
    const membership = new SwarmMembership(ctx);
    const engine = new SwarmEngine(ctx, settings, board, membership);
    registerSwarmTools({ ctx, config: settings, board, membership, engine, runtime });
}
//# sourceMappingURL=index.js.map