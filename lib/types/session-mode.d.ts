/** Per-session Swarm mode resolution, persistence, and the `/swarm` command. @module @snnh/dsh-better-swarm/session-mode */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { Session } from '@deepseek-ai/dsh-session';
import type { ProjectionHandle } from '@deepseek-ai/dsh-session-projection';
import type { SwarmProjectionState } from './projection.ts';
/** Resolves effective Swarm mode for Sessions and owns the `/swarm` command. */
export declare class SwarmModeController {
    private readonly ctx;
    private readonly projection;
    private readonly defaultEnabled;
    private readonly syncTools;
    /**
     * @param ctx - plugin context with subagents and optional commands services.
     * @param projection - registered Swarm projection handle.
     * @param defaultEnabled - effective mode when a Session has no saved selection.
     * @param syncTools - callback that recomputes per-agent swarm tool visibility.
     */
    constructor(ctx: Context, projection: ProjectionHandle<SwarmProjectionState>, defaultEnabled: boolean, syncTools: () => void);
    /**
     * Resolve one Session's effective mode.
     * @param session - Session whose projection state supplies its saved selection.
     * @returns the explicit selection, or the deployment default when absent.
     */
    effective(session: Session): boolean;
    /**
     * Resolve the root Session mode for one live Agent.
     * @param agent - live root or descendant.
     * @returns whether Swarm tools are enabled for the agent's tree.
     */
    enabledForAgent(agent: Agent): boolean;
    /** Save an explicit selection on one root Session and refresh tool visibility immediately. */
    setEnabled(root: Agent, enabled: boolean): void;
    private rootOf;
    private handleCommand;
    /** Register `/swarm` when the interactive commands service is composed. */
    registerCommand(): void;
}
//# sourceMappingURL=session-mode.d.ts.map