import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline';
/** Tools every active swarm member can call. */
export const BOARD_TOOL_NAMES = ['swarm_board_post', 'swarm_board_read', 'swarm_wait'];
/** Tracks which live child agents belong to a swarm and exposes board tools only to them. */
export class SwarmMembership {
    members = new Map();
    tools = new AgentToolRegistry();
    /** @param ctx - plugin context owning Agent lifecycle listeners. */
    constructor(ctx) {
        ctx.on('agent/created', ({ agent }) => { this.syncAgent(agent); });
        ctx.on('agent/disposed', ({ agent }) => { this.members.delete(agent.id); });
        ctx.on('subagent/start', ({ id }) => {
            const agent = ctx.agents.get(id);
            if (agent !== undefined)
                this.syncAgent(agent);
        });
    }
    /** Reserve membership before child creation so its first step sees the tools. */
    register(childId, context) {
        this.members.set(childId, context);
    }
    /** Remove membership when a member no longer runs under its coordinator. */
    unregister(childId) {
        this.members.delete(childId);
    }
    /** Return the swarm context of a live member agent. */
    contextOf(agent) {
        if (agent === undefined)
            return undefined;
        return this.members.get(agent.id);
    }
    /** Recompute the board tools one agent sees. */
    syncAgent(agent) {
        const member = this.members.has(agent.id);
        this.tools.set(agent, member ? [...BOARD_TOOL_NAMES] : []);
    }
}
//# sourceMappingURL=membership.js.map