import { pluginRecordOf } from '@deepseek-ai/dsh-session-store';
import { resolveConfig, updateResolvedConfig } from './config.js';
import { swarmBoardDomain } from './board-types.js';
import { SwarmBoardService } from './board.js';
import { isSessionRoot, SwarmMembership } from './membership.js';
import { SwarmRuntime } from './runtime.js';
import { createSwarmProjection, SwarmRecorder } from './projection.js';
import { SwarmModeController } from './session-mode.js';
import { SwarmEngine } from './swarm.js';
import { registerSwarmTools } from './tools.js';
import { swarmSystemPrompt } from './prompt.js';
/** Cordis plugin name. */
export const name = 'swarm';
/** Services required before the swarm plugin activates. */
export const inject = ['subagents', 'agents', 'tools', 'storageDomain', 'sessionProjections'];
export { Config } from './config.js';
export { SwarmError } from './error.js';
/**
 * Mount the swarm plugin: open the durable board domain, register the Session projection and tools, and wire cancellation.
 * @param ctx - plugin context providing subagents, agents, tools, storage, and session projections.
 * @param config - loader configuration; defaults resolve through `resolveConfig`.
 * @returns resolution after the board domain is open, the projection is registered, and every tool is registered.
 */
export async function apply(ctx, config = {}) {
    const settings = resolveConfig(config);
    if (!settings.enabled)
        return;
    const refreshConfig = () => {
        try {
            updateResolvedConfig(settings, config);
        }
        catch (error) {
            ctx.logger.warn(`swarm: ignoring invalid live configuration update: ${error instanceof Error ? error.message : String(error)}`);
        }
    };
    // Live settings edits reach the running plugin through the loader's volatile refs.
    ctx.on('loader/volatile-update', refreshConfig);
    refreshConfig();
    ctx.inject(['settings'], scope => scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber), 'swarm.settings-hidden'));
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
    const projection = await ctx.sessionProjections.register(createSwarmProjection(settings.defaultEnabled));
    if (ctx.fiber.uid === null)
        return;
    const recorder = new SwarmRecorder(ctx);
    const board = new SwarmBoardService(domain, settings, recorder);
    let mode;
    const canSpawn = (agent) => isSessionRoot(ctx, agent)
        && (mode === undefined ? settings.defaultEnabled : mode.enabledForAgent(agent));
    const membership = new SwarmMembership(ctx, canSpawn);
    mode = new SwarmModeController(ctx, projection, settings.defaultEnabled, () => { membership.syncAll(); });
    const engine = new SwarmEngine(ctx, settings, board, membership, recorder);
    registerSwarmTools({ ctx, config: settings, board, membership, engine, runtime, canSpawn });
    const sectionOrder = ctx.get('systemPrompt')?.getSectionOrder('TEAM_POLICY') ?? 600;
    ctx.inject(['systemPrompt'], scope => scope.effect(() => scope.systemPrompt.section({
        name: 'swarm:policy',
        retirement: 'Swarm mode is no longer available. Its instructions no longer apply.',
        order: sectionOrder,
        text: ({ agent }) => {
            if (!settings.systemPromptEnabled || agent === undefined)
                return '';
            return canSpawn(agent) ? swarmSystemPrompt(settings) : '';
        },
    }), 'swarm.system-prompt'));
    ctx.on('session/event', (_session, event) => {
        if (pluginRecordOf(event)?.type === 'plugin:swarm/mode')
            membership.syncAll();
    }, { global: true });
    membership.syncAll();
    mode.registerCommand();
}
//# sourceMappingURL=index.js.map