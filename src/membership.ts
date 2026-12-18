/** Active swarm membership and per-agent board tool visibility. @module @snnh/dsh-swarm/membership */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { SessionId } from '@deepseek-ai/dsh-session'
import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'

/** Tools every active swarm member can call. */
export const BOARD_TOOL_NAMES = ['swarm_board_post', 'swarm_board_read', 'swarm_wait'] as const

/** Membership facts needed by member-only board tools. */
export interface SwarmMemberContext {
  readonly swarmId: string
  readonly member: string
  readonly index: number
  readonly total: number
}

/** Tracks which live child agents belong to a swarm and exposes board tools only to them. */
export class SwarmMembership {
  private readonly members = new Map<SessionId, SwarmMemberContext>()
  readonly tools = new AgentToolRegistry()

  /** @param ctx - plugin context owning Agent lifecycle listeners. */
  constructor(ctx: Context) {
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
  }

  /** Remove membership when a member no longer runs under its coordinator. */
  unregister(childId: SessionId): void {
    this.members.delete(childId)
  }

  /** Return the swarm context of a live member agent. */
  contextOf(agent: Agent | undefined): SwarmMemberContext | undefined {
    if (agent === undefined) return undefined
    return this.members.get(agent.id)
  }

  /** Recompute the board tools one agent sees. */
  syncAgent(agent: Agent): void {
    const member = this.members.has(agent.id)
    this.tools.set(agent, member ? [...BOARD_TOOL_NAMES] : [])
  }
}
