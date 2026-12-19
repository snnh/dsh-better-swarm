/** Swarm plugin entry: durable board, session projection, orchestration, and model-facing tools. @module @snnh/dsh-better-swarm */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { pluginRecordOf } from '@deepseek-ai/dsh-session-store'
import { resolveConfig, updateResolvedConfig } from './config.ts'
import type { Config as SwarmConfig, PluginConfig } from './config.ts'
import { swarmBoardDomain } from './board-types.ts'
import type { SwarmBoardDomain } from './board-types.ts'
import { SwarmBoardService } from './board.ts'
import { isSessionRoot, SwarmMembership } from './membership.ts'
import { SwarmRuntime } from './runtime.ts'
import { createSwarmProjection, SwarmRecorder } from './projection.ts'
import { SwarmModeController } from './session-mode.ts'
import { SwarmEngine } from './swarm.ts'
import { registerSwarmTools } from './tools.ts'
import { swarmSystemPrompt } from './prompt.ts'

/** Cordis plugin name. */
export const name = 'swarm'
/** Services required before the swarm plugin activates. */
export const inject = ['subagents', 'agents', 'tools', 'storageDomain', 'sessionProjections']
export { Config } from './config.ts'
export type { ResolvedConfig } from './config.ts'
export { SwarmError } from './error.ts'
export type { SwarmErrorCode } from './error.ts'

/**
 * Mount the swarm plugin: open the durable board domain, register the Session projection and tools, and wire cancellation.
 * @param ctx - plugin context providing subagents, agents, tools, storage, and session projections.
 * @param config - loader configuration; defaults resolve through `resolveConfig`.
 * @returns resolution after the board domain is open, the projection is registered, and every tool is registered.
 */
export async function apply(ctx: Context, config: SwarmConfig | PluginConfig = {}): Promise<void> {
  const settings = resolveConfig(config)
  if (!settings.enabled) return
  const refreshConfig = (): void => {
    try {
      updateResolvedConfig(settings, config)
    } catch (error) {
      ctx.logger.warn(`swarm: ignoring invalid live configuration update: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  // Live settings edits reach the running plugin through the loader's volatile refs.
  ctx.on('loader/volatile-update', refreshConfig)
  refreshConfig()
  ctx.inject(['settings'], scope => scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber), 'swarm.settings-hidden'))
  const runtime = new SwarmRuntime()
  let domain: SwarmBoardDomain | undefined
  ctx.effect(() => async () => {
    await runtime.dispose()
    if (domain !== undefined) await domain.close()
  }, 'swarm.runtime')
  domain = await ctx.storageDomain.open(swarmBoardDomain)
  if (ctx.fiber.uid === null) {
    await domain.close()
    return
  }
  const projection = await ctx.sessionProjections.register(createSwarmProjection(settings.defaultEnabled))
  if (ctx.fiber.uid === null) return
  const recorder = new SwarmRecorder(ctx)
  const board = new SwarmBoardService(domain, settings, recorder)
  let mode: SwarmModeController | undefined
  const canSpawn = (agent: Agent): boolean => isSessionRoot(ctx, agent)
    && (mode === undefined ? settings.defaultEnabled : mode.enabledForAgent(agent))
  const membership = new SwarmMembership(ctx, canSpawn)
  mode = new SwarmModeController(ctx, projection, settings.defaultEnabled, () => { membership.syncAll() })
  const engine = new SwarmEngine(ctx, settings, board, membership, recorder)
  registerSwarmTools({ ctx, config: settings, board, membership, engine, runtime, canSpawn })
  const sectionOrder = ctx.get('systemPrompt')?.getSectionOrder('TEAM_POLICY') ?? 600
  ctx.inject(['systemPrompt'], scope => scope.effect(() => scope.systemPrompt.section({
    name: 'swarm:policy',
    retirement: 'Swarm mode is no longer available. Its instructions no longer apply.',
    order: sectionOrder,
    text: ({ agent }) => {
      if (!settings.systemPromptEnabled || agent === undefined) return ''
      return canSpawn(agent) ? swarmSystemPrompt(settings) : ''
    },
  }), 'swarm.system-prompt'))
  ctx.on('session/event', (_session, event) => {
    if (pluginRecordOf(event)?.type === 'plugin:swarm/mode') membership.syncAll()
  }, { global: true })
  membership.syncAll()
  mode.registerCommand()
}
