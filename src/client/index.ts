/** Swarm Client plugin: mode switch, Session panel activity, and tool cards. @module @snnh/dsh-better-swarm/client */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type {} from '@deepseek-ai/dsh-client-ui-tool/client'
import type {} from '@deepseek-ai/dsh-client-ui-session-panel/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { en, zh, NS } from './locales.ts'
import type { SwarmKey } from './locales.ts'
import { SwarmBoardToolRow } from './SwarmBoardToolRow.tsx'
import { SwarmModePane, SwarmModeToggle } from './SwarmModeToggle.tsx'
import type { SwarmModePaneInjected } from './SwarmModeToggle.tsx'
import { SwarmActivityContent, SwarmActivityIcon } from './SwarmPanel.tsx'
import type { SwarmActivityInjected } from './SwarmPanel.tsx'
import { SwarmToolCard } from './SwarmToolCard.tsx'
import { SwarmView } from './SwarmView.tsx'
import type { SwarmViewInjected } from './SwarmView.tsx'
import { SwarmConfigPage } from './SwarmConfigPage.tsx'
import { ROW_CONFIG_KEY, SWARM_CONFIG_NS, SwarmConfigPageController } from './swarm-config.ts'
import { swarmActivities } from './swarm-activities.ts'
import type {} from '../projection-types.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** Swarm Client copy. */
    swarm: SwarmKey
  }
}

/** Browser services required by the Swarm Client plugin. */
export const inject = ['slots', 'locale']

/**
 * Mount the Swarm Client UI: model-menu switch and pane, Session panel activity, and tool cards.
 * @param ctx - browser plugin context with slots and locale services.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'swarm: dictionaries')
  const t = ctx.locale.bind(NS) as TranslateNS<typeof NS>

  ctx.slots.inject('tool.call.toolview', function* () {
    yield ctx.slots.register({ name: 'tool.call.toolview', key: 'spawn_swarm', locale: NS }, SwarmToolCard)
    yield ctx.slots.register({ name: 'tool.call.toolview', key: 'swarm_board_post', locale: NS }, SwarmBoardToolRow)
    yield ctx.slots.register({ name: 'tool.call.toolview', key: 'swarm_board_read', locale: NS }, SwarmBoardToolRow)
    yield ctx.slots.register({ name: 'tool.call.toolview', key: 'swarm_wait', locale: NS }, SwarmBoardToolRow)
  })

  ctx.inject(['remote', 'remote.commands'], (scope) => {
    const selectSwarmMode = async (sessionId: SessionId, enabled: boolean): Promise<string | null> => {
      const result = await scope.remote.commands.execute(sessionId, `/swarm ${enabled ? 'on' : 'off'}`, [])
      if (!result.ok) return result.error.message
      if (result.value === undefined) return t('mode.unavailable')
      if (result.value.result.kind === 'error') return result.value.result.text ?? t('mode.commandFailed')
      return null
    }
    scope.slots.inject('conversation.input.model.options', () => scope.slots.register({
      name: 'conversation.input.model.options',
      id: 'swarm',
      locale: NS,
    }, SwarmModeToggle))
    scope.slots.inject('conversation.input.model.pane', () => scope.slots.register({
      name: 'conversation.input.model.pane',
      key: 'swarm',
      locale: NS,
      inject: (sessionId): SwarmModePaneInjected => ({
        selectSwarmMode: enabled => selectSwarmMode(sessionId, enabled),
      }),
    }, SwarmModePane))
  })

  ctx.inject(['sessions', 'sessionPanelActivities'], (scope) => {
    scope.effect(() => scope.sessionPanelActivities.register({
      id: 'swarm',
      // After shared tasks (250), before background jobs (300).
      order: 260,
      showOnIsland: true,
      title: () => t('activity.title'),
      observe: (sessionId) => {
        let cachedView = scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.swarm
        let cachedRevision = -1
        let cached: ReturnType<typeof swarmActivities> = []
        return {
          getSnapshot: () => {
            const view = scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.swarm
            const revision = ctx.locale.getSnapshot().revision
            if (view !== cachedView || revision !== cachedRevision) {
              cachedView = view
              cachedRevision = revision
              cached = swarmActivities(view, t)
            }
            return cached
          },
          subscribe: (listener) => {
            const offs = [scope.sessions.list.subscribe(listener), ctx.locale.subscribe(listener)]
            return () => {
              for (const off of offs) off()
            }
          },
        }
      },
    }), 'swarm: activity')
    scope.slots.inject('conversation.session.panel.activity.icon', () => scope.slots.register({
      name: 'conversation.session.panel.activity.icon',
      key: 'swarm',
    }, SwarmActivityIcon))
    scope.slots.inject('conversation.session.panel.activity.item.content', () => scope.slots.register({
      name: 'conversation.session.panel.activity.item.content',
      key: 'swarm',
      locale: NS,
      inject: (): SwarmActivityInjected => ({
        openTranscript: (childId) => {
          const workspace = scope.get('uiWorkspace')
          if (workspace === undefined) return
          const id = childId as SessionId
          workspace.openSession(scope.sessions.subagentAddress(id) ?? id)
        },
      }),
    }, SwarmActivityContent))
  })

  // Live configuration page for the Swarm row on the Plugins page.
  ctx.inject(['configForms', 'slots'], (scope) => {
    scope.effect(() => scope.configForms.whileServed([SWARM_CONFIG_NS], () => {
      const controller = new SwarmConfigPageController(scope.configForms.get(SWARM_CONFIG_NS))
      const face = controller.inject()
      const unregister = scope.slots.inject('plugins.row.config', () => scope.slots.register({
        name: 'plugins.row.config',
        key: ROW_CONFIG_KEY,
        locale: NS,
        inject: () => face,
      }, SwarmConfigPage))
      return () => {
        unregister()
        controller.dispose()
      }
    }), 'swarm: config page')
  })

  // Main Conversation tab listing every Swarm board of this Session.
  ctx.inject(['sessions', 'uiWorkspace', 'slots'], (scope) => {
    scope.slots.inject('conversation.view', () => scope.slots.register({
      name: 'conversation.view',
      id: 'swarm',
      order: 20,
      locale: NS,
      label: () => t('view.swarm'),
      inject: (): SwarmViewInjected => ({
        openTranscript: (childId) => {
          const id = childId as SessionId
          scope.uiWorkspace.openSession(scope.sessions.subagentAddress(id) ?? id)
        },
      }),
    }, SwarmView))
  })
}
