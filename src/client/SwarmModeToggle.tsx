/** Session model-menu summary and settings pane for Swarm mode. @module @snnh/dsh-better-swarm/client/SwarmModeToggle */
import { useCallback, useId, useState } from 'react'
import { IconChevronRightOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime, InjectFace } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type {} from '../projection-types.ts'
import type { NS } from './locales.ts'
import css from './SwarmModeToggle.module.css'

/** Host action face injected into the model-menu Swarm pane. */
export interface SwarmModePaneInjected {
  /** Save the root Session selection through the `/swarm` command. */
  selectSwarmMode: (enabled: boolean) => Promise<string | null>
}

/** Full props of the model-menu Swarm summary row. */
export type SwarmModeToggleProps = PropsRuntime<'conversation.input.model.options'> & PropsLocale<typeof NS>

/** Full props of the model-menu Swarm settings pane. */
export type SwarmModePaneProps = PropsRuntime<'conversation.input.model.pane'>
  & PropsLocale<typeof NS> & InjectFace<SwarmModePaneInjected>

/**
 * Show the saved Swarm state and open its settings without changing the mode.
 * @param props - Session projection, pane navigation, and locale.
 * @returns the summary row for a root Session.
 */
export function SwarmModeToggle(props: SwarmModeToggleProps) {
  const addressedChild = props.useSession(snapshot => snapshot.subagent !== null)
  const listedChild = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent')
  if (addressedChild || listedChild) return null
  return <RootSwarmModeSummary {...props} />
}

function RootSwarmModeSummary({ useProjection, locked, openPane, t }: SwarmModeToggleProps) {
  const view = useProjection('swarm')
  if (view === undefined) return null
  return (
    <button
      type="button"
      role="menuitem"
      className={css.summary}
      data-model-menu-pane="swarm"
      disabled={locked}
      onClick={() => { openPane({ key: 'swarm', title: t('mode.label') }) }}
    >
      <span className={css.summaryLabel}>{t('mode.label')}</span>
      <span className={css.state}>{t(view.mode ? 'mode.on' : 'mode.off')}</span>
      <IconChevronRightOutlineRegular className={css.chevron} aria-hidden="true" />
    </button>
  )
}

/**
 * Present the explanation and persisted Swarm switch for a root Session.
 * @param props - Session projections, mode operations, menu dismissal, and locale.
 * @returns the settings pane content when its projection is available.
 */
export function SwarmModePane(props: SwarmModePaneProps) {
  const addressedChild = props.useSession(snapshot => snapshot.subagent !== null)
  const listedChild = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent')
  if (addressedChild || listedChild) return null
  return <RootSwarmModePane {...props} />
}

function RootSwarmModePane({ useProjection, locked, reportFailure, selectSwarmMode, t }: SwarmModePaneProps) {
  const view = useProjection('swarm')
  const [pending, setPending] = useState(false)
  const descriptionId = useId()
  const select = useCallback((next: boolean): void => {
    if (locked || pending) return
    setPending(true)
    void selectSwarmMode(next).then((failure) => {
      if (failure !== null) reportFailure(t('mode.failed', { message: failure }))
    }, (error: unknown) => {
      reportFailure(t('mode.failed', { message: error instanceof Error ? error.message : String(error) }))
    }).finally(() => { setPending(false) })
  }, [locked, pending, reportFailure, selectSwarmMode, t])
  if (view === undefined) return null
  const enabled = view.mode
  return (
    <div className={css.pane}>
      <div className={css.row}>
        <span className={css.label}>{t('mode.label')}</span>
        <span className={css.state} aria-live="polite">
          {pending ? t('mode.pending') : t(enabled ? 'mode.on' : 'mode.off')}
        </span>
        <Switch
          className={css.toggle}
          checked={enabled}
          disabled={locked || pending}
          label={t('mode.label')}
          onChange={select}
          autoFocus
          describedBy={descriptionId}
        />
      </div>
      <p id={descriptionId} className={css.description}>{t('mode.description')}</p>
    </div>
  )
}
