/** Active swarm membership and per-agent swarm tool visibility. @module @snnh/dsh-better-swarm/membership */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { SessionId } from '@deepseek-ai/dsh-session'
import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'

/** Tools every active swarm member can call. */
export const BOARD_TOOL_NAMES = ['swarm_board_post', 'swarm_board_read', 'swarm_wait'] as const
/** Tool visible to non-member agents when Swarm mode is enabled. */
export const SPAWN_TOOL_NAME = 'spawn_swarm'

/** Membership facts needed by member-only board tools. */
export interface SwarmMemberContext {
  readonly swarmId: string
  readonly member: string
  readonly index: number
  readonly total: number
}

/**
 * Report whether an agent is the root of its live subagent tree.
 * @param ctx - context providing the subagent runtime.
 * @param agent - candidate agent.
 * @returns true only when the runtime accepts the agent and it is its own root.
 */
export function isSessionRoot(ctx: Pick<Context, 'subagents'>, agent: Agent): boolean {
  try {
    return ctx.subagents.rootOf(agent) === agent
  } catch (_notLive) {
    // UNAUTHORIZED or any other lookup failure means the agent cannot be treated as a root.
    return false
  }
}

/** Tracks live swarm members and exposes the right swarm tools per agent. */
export class SwarmMembership {
  private readonly members = new Map<SessionId, SwarmMemberContext>()
  readonly tools = new AgentToolRegistry()

  /**
   * @param ctx - plugin context owning Agent lifecycle listeners.
   * @param canSpawn - resolves whether Swarm mode allows an agent to start a swarm.
   */
  constructor(private readonly ctx: Context, private readonly canSpawn: (agent: Agent) => boolean) {
    ctx.on('agent/created', ({ agent }) => { this.syncAgent(agent) })
    ctx.on('agent/disposed', ({ agent }) => { this.members.delete(agent.id) })
    ctx.on('subagent/start', ({ id }) => {
      const agent = ctx.agents.get(id)
      if (agent !== undefined) this.syncAgent(agent)
    })
  }

  /** Reserve membership before child creation so its first step sees the tools. */
  register(childId: SessionId, context: SwarmMemberContext): void {
    this.members.set(childId, context)
    const agent = this.ctx.agents.get(childId)
    if (agent !== undefined) this.syncAgent(agent)
  }

  /** Remove membership when a member no longer runs under its coordinator. */
  unregister(childId: SessionId): void {
    this.members.delete(childId)
    const agent = this.ctx.agents.get(childId)
    if (agent !== undefined) this.syncAgent(agent)
  }

  /** Return the swarm context of a live member agent. */
  contextOf(agent: Agent | undefined): SwarmMemberContext | undefined {
    if (agent === undefined) return undefined
    return this.members.get(agent.id)
  }

  /** Recompute the swarm tools one agent sees. */
  syncAgent(agent: Agent): void {
    if (this.members.has(agent.id)) {
      this.tools.set(agent, [...BOARD_TOOL_NAMES])
      return
    }
    this.tools.set(agent, this.canSpawn(agent) ? [SPAWN_TOOL_NAME] : [])
  }

  /** Recompute tool visibility for every live Agent after a mode change or plugin load. */
  syncAll(): void {
    for (const agent of this.ctx.agents.list()) this.syncAgent(agent)
  }
}
