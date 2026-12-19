/** Swarm live configuration page for the Plugins row. @module @snnh/dsh-better-swarm/client/SwarmConfigPage */
import { useId } from 'react'
import type { CSSProperties } from 'react'
import { SettingsForm, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type { NS } from './locales.ts'
import type { SwarmConfigPageFace } from './swarm-config.ts'

/** Props the Plugins page injects into the Swarm configuration page. */
export type SwarmConfigPageProps = PropsRuntime<'plugins.row.config'>
  & PropsLocale<typeof NS>
  & InjectFace<SwarmConfigPageFace>

const section: CSSProperties = { display: 'grid', gap: 14, marginBottom: 18 }
const fieldStyle: CSSProperties = { display: 'grid', gap: 2 }
const label: CSSProperties = { fontSize: 12, opacity: 0.75 }
const input: CSSProperties = { width: '100%', boxSizing: 'border-box' }
const hint: CSSProperties = { fontSize: 11, opacity: 0.65 }
const toggleRow: CSSProperties = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }
const invalid: CSSProperties = { color: 'var(--dsw-alias-state-error-primary, #c0392b)', fontSize: 11 }

/**
 * Render the Swarm configuration row page or its one-line summary.
 * @param props - locale copy, the page snapshot, and its edit/save actions.
 * @returns the summary sentence or the editable form.
 */
export function SwarmConfigPage(props: SwarmConfigPageProps) {
  const { t } = props
  const state = props.useSwarmConfig(snapshot => snapshot)
  const headingId = useId()
  if (props.view === 'summary') return t('config.summary', { concurrency: state.effective.maxConcurrentMembers ?? 4 })
  const numberInput = (
    field: 'maxConcurrentMembers' | 'maxMembers' | 'memberMaxTurns',
    titleKey: 'config.concurrency' | 'config.maxMembers' | 'config.memberMaxTurns',
    hintKey: 'config.concurrencyHint' | 'config.maxMembersHint' | 'config.memberMaxTurnsHint',
    min: number,
  ) => (
    <label style={fieldStyle} key={field}>
      <span style={label}>{t(titleKey)}</span>
      <input
        style={input}
        type="number"
        min={min}
        value={state[field].text}
        placeholder={field === 'memberMaxTurns' ? t('config.placeholder') : undefined}
        aria-invalid={state[field].invalid || undefined}
        onChange={event => { props.edit(field, event.target.value) }}
      />
      <span style={hint}>{t(hintKey)}</span>
      {state[field].invalid ? <span style={invalid}>{t('config.invalid')}</span> : null}
    </label>
  )
  const toggle = (
    field: 'synthesisEnabled' | 'systemPromptEnabled',
    titleKey: 'config.synthesisEnabled' | 'config.systemPromptEnabled',
    hintKey: 'config.synthesisEnabledHint' | 'config.systemPromptEnabledHint',
  ) => (
    <div style={toggleRow} key={field}>
      <div style={fieldStyle}>
        <span style={label}>{t(titleKey)}</span>
        <span style={hint}>{t(hintKey)}</span>
      </div>
      <Switch
        checked={state[field].text === 'true'}
        label={t(titleKey)}
        onChange={(next) => { props.edit(field, next ? 'true' : 'false') }}
      />
    </div>
  )
  return (
    <SettingsForm
      labels={{
        unavailable: t('config.unavailable'),
        readOnly: t('config.notWritable'),
        saveFailed: t('config.saveFailed'),
        save: t('config.save'),
        saving: t('config.saving'),
      }}
      state={state}
      onSave={props.save}
      onDiscard={props.discard}
    >
      <section style={section} aria-labelledby={`${headingId}-description`}>
        <p id={`${headingId}-description`} style={hint}>{t('config.description')}</p>
        {numberInput('maxConcurrentMembers', 'config.concurrency', 'config.concurrencyHint', 1)}
        {numberInput('maxMembers', 'config.maxMembers', 'config.maxMembersHint', 2)}
        {numberInput('memberMaxTurns', 'config.memberMaxTurns', 'config.memberMaxTurnsHint', 1)}
        {toggle('synthesisEnabled', 'config.synthesisEnabled', 'config.synthesisEnabledHint')}
        {toggle('systemPromptEnabled', 'config.systemPromptEnabled', 'config.systemPromptEnabledHint')}
      </section>
    </SettingsForm>
  )
}
