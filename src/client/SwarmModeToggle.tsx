/** Session model-menu switch for Swarm mode. @module @snnh/dsh-swarm/client/SwarmModeToggle */
import { useCallback, useState } from 'react'
import type { PropsLocale, PropsRuntime, InjectFace } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type {} from '../projection-types.ts'
import type { NS } from './locales.ts'

/** Host action face injected into the model-menu Swarm switch. */
export interface SwarmModeInjected {
  /** Save one root Session selection through the `/swarm` command. */
  selectSwarmMode: (sessionId: SessionId, enabled: boolean) => Promise<string | null>
}

/** Full props of the model-menu Swarm switch. */
export type SwarmModeToggleProps = PropsRuntime<'conversation.input.model.options'> & PropsLocale<typeof NS> & InjectFace<SwarmModeInjected>

const STYLES = `
.dsh-swarm-mode-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 32px; padding: 6px 10px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 18px; text-align: left; cursor: pointer; }
.dsh-swarm-mode-row:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-swarm-mode-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dsh-swarm-mode-row:disabled { cursor: default; opacity: 0.6; }
.dsh-swarm-mode-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-swarm-mode-side { display: flex; align-items: center; gap: 8px; flex: none; }
.dsh-swarm-mode-state { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.dsh-swarm-mode-track { position: relative; width: 28px; height: 16px; border-radius: 999px; background: var(--dsw-alias-border-l3); transition: background 120ms ease; }
.dsh-swarm-mode-row[data-checked="true"] .dsh-swarm-mode-track { background: var(--dsw-alias-state-business-primary); }
.dsh-swarm-mode-thumb { position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--dsw-alias-label-primary-foreground); transition: transform 120ms ease; }
.dsh-swarm-mode-row[data-checked="true"] .dsh-swarm-mode-thumb { transform: translateX(12px); }
`

/** Render the root-Session Swarm switch inside the model menu. */
export function SwarmModeToggle(props: SwarmModeToggleProps) {
  const addressedChild = props.useSession(snapshot => snapshot.subagent !== null)
  const listedChild = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent')
  if (addressedChild || listedChild) return null
  return <RootSwarmModeToggle {...props} />
}

function RootSwarmModeToggle({ useProjection, sessionId, locked, reportFailure, selectSwarmMode, t }: SwarmModeToggleProps) {
  const view = useProjection('swarm')
  const [pending, setPending] = useState(false)
  const select = useCallback((next: boolean): void => {
    if (locked || pending) return
    setPending(true)
    void selectSwarmMode(sessionId, next).then((failure) => {
      if (failure !== null) reportFailure(t('mode.failed', { message: failure }))
    }, (error: unknown) => {
      reportFailure(t('mode.failed', { message: error instanceof Error ? error.message : String(error) }))
    }).finally(() => { setPending(false) })
  }, [locked, pending, reportFailure, selectSwarmMode, sessionId, t])
  if (view === undefined) return null
  const enabled = view.mode
  const disabled = locked || pending
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={t('mode.label')}
      title={t('mode.description')}
      className="dsh-swarm-mode-row"
      data-checked={enabled}
      disabled={disabled}
      onClick={() => { select(!enabled) }}
    >
      <style>{STYLES}</style>
      <span className="dsh-swarm-mode-label">{t('mode.label')}</span>
      <span className="dsh-swarm-mode-side">
        <span className="dsh-swarm-mode-state">{pending ? t('mode.pending') : t(enabled ? 'mode.on' : 'mode.off')}</span>
        <span className="dsh-swarm-mode-track" aria-hidden="true"><span className="dsh-swarm-mode-thumb" /></span>
      </span>
    </button>
  )
}
