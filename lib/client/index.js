import { en, zh, NS } from './locales.js';
import { SwarmBoardToolRow } from './SwarmBoardToolRow.js';
import { SwarmModePane, SwarmModeToggle } from './SwarmModeToggle.js';
import { SwarmActivityContent, SwarmActivityIcon } from './SwarmPanel.js';
import { SwarmToolCard } from './SwarmToolCard.js';
import { SwarmView } from './SwarmView.js';
import { SwarmConfigPage } from './SwarmConfigPage.js';
import { ROW_CONFIG_KEY, SWARM_CONFIG_NS, SwarmConfigPageController } from './swarm-config.js';
import { swarmActivities } from './swarm-activities.js';
/** Browser services required by the Swarm Client plugin. */
export const inject = ['slots', 'locale'];
/**
 * Mount the Swarm Client UI: model-menu switch and pane, Session panel activity, and tool cards.
 * @param ctx - browser plugin context with slots and locale services.
 */
export function apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'swarm: dictionaries');
    const t = ctx.locale.bind(NS);
    ctx.slots.inject('tool.call.toolview', function* () {
        yield ctx.slots.register({ name: 'tool.call.toolview', key: 'spawn_swarm', locale: NS }, SwarmToolCard);
        yield ctx.slots.register({ name: 'tool.call.toolview', key: 'swarm_board_post', locale: NS }, SwarmBoardToolRow);
        yield ctx.slots.register({ name: 'tool.call.toolview', key: 'swarm_board_read', locale: NS }, SwarmBoardToolRow);
        yield ctx.slots.register({ name: 'tool.call.toolview', key: 'swarm_wait', locale: NS }, SwarmBoardToolRow);
    });
    ctx.inject(['remote', 'remote.commands'], (scope) => {
        const selectSwarmMode = async (sessionId, enabled) => {
            const result = await scope.remote.commands.execute(sessionId, `/swarm ${enabled ? 'on' : 'off'}`, []);
            if (!result.ok)
                return result.error.message;
            if (result.value === undefined)
                return t('mode.unavailable');
            if (result.value.result.kind === 'error')
                return result.value.result.text ?? t('mode.commandFailed');
            return null;
        };
        scope.slots.inject('conversation.input.model.options', () => scope.slots.register({
            name: 'conversation.input.model.options',
            id: 'swarm',
            locale: NS,
        }, SwarmModeToggle));
        scope.slots.inject('conversation.input.model.pane', () => scope.slots.register({
            name: 'conversation.input.model.pane',
            key: 'swarm',
            locale: NS,
            inject: (sessionId) => ({
                selectSwarmMode: enabled => selectSwarmMode(sessionId, enabled),
            }),
        }, SwarmModePane));
    });
    ctx.inject(['sessions', 'sessionPanelActivities'], (scope) => {
        scope.effect(() => scope.sessionPanelActivities.register({
            id: 'swarm',
            // After shared tasks (250), before background jobs (300).
            order: 260,
            showOnIsland: true,
            title: () => t('activity.title'),
            observe: (sessionId) => {
                let cachedView = scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.swarm;
                let cachedRevision = -1;
                let cached = [];
                return {
                    getSnapshot: () => {
                        const view = scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.swarm;
                        const revision = ctx.locale.getSnapshot().revision;
                        if (view !== cachedView || revision !== cachedRevision) {
                            cachedView = view;
                            cachedRevision = revision;
                            cached = swarmActivities(view, t);
                        }
                        return cached;
                    },
                    subscribe: (listener) => {
                        const offs = [scope.sessions.list.subscribe(listener), ctx.locale.subscribe(listener)];
                        return () => {
                            for (const off of offs)
                                off();
                        };
                    },
                };
            },
        }), 'swarm: activity');
        scope.slots.inject('conversation.session.panel.activity.icon', () => scope.slots.register({
            name: 'conversation.session.panel.activity.icon',
            key: 'swarm',
        }, SwarmActivityIcon));
        scope.slots.inject('conversation.session.panel.activity.item.content', () => scope.slots.register({
            name: 'conversation.session.panel.activity.item.content',
            key: 'swarm',
            locale: NS,
            inject: () => ({
                openTranscript: (childId) => {
                    const workspace = scope.get('uiWorkspace');
                    if (workspace === undefined)
                        return;
                    const id = childId;
                    workspace.openSession(scope.sessions.subagentAddress(id) ?? id);
                },
            }),
        }, SwarmActivityContent));
    });
    // Live configuration page for the Swarm row on the Plugins page.
    ctx.inject(['configForms', 'slots'], (scope) => {
        scope.effect(() => scope.configForms.whileServed([SWARM_CONFIG_NS], () => {
            const controller = new SwarmConfigPageController(scope.configForms.get(SWARM_CONFIG_NS));
            const face = controller.inject();
            const unregister = scope.slots.inject('plugins.row.config', () => scope.slots.register({
                name: 'plugins.row.config',
                key: ROW_CONFIG_KEY,
                locale: NS,
                inject: () => face,
            }, SwarmConfigPage));
            return () => {
                unregister();
                controller.dispose();
            };
        }), 'swarm: config page');
    });
    // Main Conversation tab listing every Swarm board of this Session.
    ctx.inject(['sessions', 'uiWorkspace', 'slots'], (scope) => {
        scope.slots.inject('conversation.view', () => scope.slots.register({
            name: 'conversation.view',
            id: 'swarm',
            order: 20,
            locale: NS,
            label: () => t('view.swarm'),
            inject: () => ({
                openTranscript: (childId) => {
                    const id = childId;
                    scope.uiWorkspace.openSession(scope.sessions.subagentAddress(id) ?? id);
                },
            }),
        }, SwarmView));
    });
}
//# sourceMappingURL=index.js.map