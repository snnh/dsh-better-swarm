/** Swarm plugin entry: durable board, orchestration, and model-facing tools. @module @snnh/dsh-swarm */
import type { Context } from '@deepseek-ai/cordis'
import { resolveConfig } from './config.ts'
import type { Config as SwarmConfig } from './config.ts'
import { swarmBoardDomain } from './board-types.ts'
import type { SwarmBoardDomain } from './board-types.ts'
import { SwarmBoardService } from './board.ts'
import { SwarmMembership } from './membership.ts'
import { SwarmRuntime } from './runtime.ts'
import { SwarmEngine } from './swarm.ts'
import { registerSwarmTools } from './tools.ts'

/** Cordis plugin name. */
export const name = 'swarm'
/** Services required before the swarm plugin activates. */
export const inject = ['subagents', 'agents', 'tools', 'storageDomain']
export { Config } from './config.ts'
export type { ResolvedConfig } from './config.ts'
export { SwarmError } from './error.ts'
export type { SwarmErrorCode } from './error.ts'

/**
 * Mount the swarm plugin: open the durable board domain, register tools, and wire cancellation.
 * @param ctx - plugin context providing subagents, agents, tools, and storage.
 * @param config - loader configuration; defaults resolve through `resolveConfig`.
 * @returns resolution after the board domain is open and every tool is registered.
 */
export async function apply(ctx: Context, config: SwarmConfig = {}): Promise<void> {
  const settings = resolveConfig(config)
  if (!settings.enabled) return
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
  const board = new SwarmBoardService(domain, settings)
  const membership = new SwarmMembership(ctx)
  const engine = new SwarmEngine(ctx, settings, board, membership)
  registerSwarmTools({ ctx, config: settings, board, membership, engine, runtime })
}
