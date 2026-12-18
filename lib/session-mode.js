import { appendPluginRecord } from '@deepseek-ai/dsh-session-store';
import { SubagentError } from '@deepseek-ai/dsh-subagent';
/** Resolves effective Swarm mode for Sessions and owns the `/swarm` command. */
export class SwarmModeController {
    ctx;
    projection;
    defaultEnabled;
    syncTools;
    /**
     * @param ctx - plugin context with subagents and optional commands services.
     * @param projection - registered Swarm projection handle.
     * @param defaultEnabled - effective mode when a Session has no saved selection.
     * @param syncTools - callback that recomputes per-agent swarm tool visibility.
     */
    constructor(ctx, projection, defaultEnabled, syncTools) {
        this.ctx = ctx;
        this.projection = projection;
        this.defaultEnabled = defaultEnabled;
        this.syncTools = syncTools;
    }
    /**
     * Resolve one Session's effective mode.
     * @param session - Session whose projection state supplies its saved selection.
     * @returns the explicit selection, or the deployment default when absent.
     */
    effective(session) {
        try {
            const state = this.projection.stateOf(session);
            return state.mode ?? this.defaultEnabled;
        }
        catch (_projectionFailure) {
            // A corrupt projection checkpoint must not block model work; use the deployment default.
            return this.defaultEnabled;
        }
    }
    /**
     * Resolve the root Session mode for one live Agent.
     * @param agent - live root or descendant.
     * @returns whether Swarm tools are enabled for the agent's tree.
     */
    enabledForAgent(agent) {
        let root;
        try {
            root = this.ctx.subagents.rootOf(agent);
        }
        catch (error) {
            if (error instanceof SubagentError && error.code === 'UNAUTHORIZED')
                return false;
            throw error;
        }
        return this.effective(root.session);
    }
    /** Save an explicit selection on one root Session and refresh tool visibility immediately. */
    setEnabled(root, enabled) {
        appendPluginRecord(root.session, 'plugin:swarm/mode', { enabled });
        this.syncTools();
    }
    rootOf(agent) {
        try {
            return this.ctx.subagents.rootOf(agent);
        }
        catch (error) {
            if (error instanceof SubagentError && error.code === 'UNAUTHORIZED')
                return undefined;
            throw error;
        }
    }
    handleCommand(agent, rawInput) {
        const input = rawInput.trim().toLowerCase();
        const root = this.rootOf(agent);
        if (root === undefined) {
            return { kind: 'error', text: 'Swarm mode is available only for a live Session root.' };
        }
        if (input === '' || input === 'status') {
            const state = this.effective(root.session);
            return { kind: 'success', text: `Swarm tools are ${state ? 'on' : 'off'} for this session. Use /swarm on or /swarm off.` };
        }
        if (input !== 'on' && input !== 'off') {
            return { kind: 'error', text: 'Usage: /swarm [on|off|status]' };
        }
        if (root !== agent) {
            return { kind: 'error', text: 'Run /swarm from the root session to change its Swarm mode.' };
        }
        const enabled = input === 'on';
        try {
            this.setEnabled(root, enabled);
        }
        catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            return { kind: 'error', text: `Could not change Swarm mode: ${detail}` };
        }
        return { kind: 'success', text: `Swarm tools ${enabled ? 'enabled' : 'disabled'} for this session.` };
    }
    /** Register `/swarm` when the interactive commands service is composed. */
    registerCommand() {
        this.ctx.inject(['commands'], (scope) => {
            scope.effect(() => scope.commands.register({
                name: 'swarm',
                description: 'Turn Swarm tools on or off for this session; show the current mode',
                input: { hint: '[on|off|status]' },
                recordInput: false,
                handler: ({ agent, rawInput }) => this.handleCommand(agent, rawInput),
            }), 'swarm.command');
        });
    }
}
//# sourceMappingURL=session-mode.js.map