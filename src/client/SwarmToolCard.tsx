/** Chat tool card for spawn_swarm. @module @snnh/dsh-swarm/client/SwarmToolCard */
import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StartedToolCallViewProps, ToolCallViewProps } from '@deepseek-ai/dsh-client-ui-tool/client'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { SwarmKey, NS } from './locales.ts'
import { clipText, memberStatusLabel } from './swarm-activities.ts'
import { parseSwarmArgs, parseSwarmMeta } from './card-model.ts'
import type { SwarmCardArgs, SwarmCardMeta } from './card-model.ts'

type Copy = (key: SwarmKey, params?: Record<string, string | number>) => string
type SwarmToolCardProps = ToolCallViewProps & PropsLocale<typeof NS>

const SWARM_ICON = <IconAgentsOutlineRegular size={14} />
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = (): void => undefined

const STYLES = `
.dsh-swarm-card { display: flex; flex-direction: column; }
.dsh-swarm-dot { flex: none; width: 2px; height: 2px; border-radius: 1px; margin: 0 8px; background: var(--dsw-alias-label-caption); }
.dsh-swarm-summary { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--dsh-content-font-size-secondary, 13px); line-height: calc(24px + var(--dsh-content-font-delta, 0px)); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-summary-error { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-summary-stopped { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-body { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 6px 4px; }
.dsh-swarm-section { display: flex; flex-direction: column; gap: 6px; padding: 9px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-1); }
.dsh-swarm-heading { font-size: 11px; font-weight: 500; line-height: 16px; color: var(--dsw-alias-label-caption); text-transform: uppercase; letter-spacing: 0.04em; }
.dsh-swarm-text { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-pre { margin: 0; max-height: 260px; overflow: auto; padding: 8px 10px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-code-block-small); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-muted { color: var(--dsw-alias-label-tertiary); }
.dsh-swarm-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-swarm-item-head { display: flex; align-items: baseline; gap: 6px; min-width: 0; flex-wrap: wrap; font-size: 12px; line-height: 18px; }
.dsh-swarm-name { font-weight: 500; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.dsh-swarm-tags { color: var(--dsw-alias-label-tertiary); font-size: 11px; overflow-wrap: anywhere; }
.dsh-swarm-task { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; overflow-wrap: anywhere; }
.dsh-swarm-status { flex: none; font-size: 11px; line-height: 16px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-status[data-status="completed"] { color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-state-success-tertiary); }
.dsh-swarm-status[data-status="started"], .dsh-swarm-status[data-status="queued"] { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); }
.dsh-swarm-status[data-status="failed"] { color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-state-error-secondary); }
.dsh-swarm-status[data-status="aborted"] { color: var(--dsw-alias-state-warn-label); background: var(--dsw-alias-state-warn-tertiary); }
.dsh-swarm-error { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-warn { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-error-text { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; white-space: pre-wrap; overflow-wrap: anywhere; }
`

function resultText(block: StartedToolCallViewProps['block']): string | null {
  if (!('kind' in block)) return null
  const parts: string[] = []
  for (const item of block.content) {
    parts.push(item.type === 'text' ? item.text : JSON.stringify(item, null, 2))
  }
  if (parts.length === 0 && block.error !== undefined) parts.push(`${block.error.name}: ${block.error.code}`)
  return parts.join('\n') || null
}

function firstLine(text: string): string {
  const newline = text.indexOf('\n')
  return newline === -1 ? text : text.slice(0, newline)
}

function memberTags(member: SwarmCardMeta['members'][number]): string[] {
  return [member.role, `${member.provider}/${member.model}`].filter((part): part is string => part !== undefined && part.length > 0)
}

function summaryFor(meta: SwarmCardMeta | undefined, args: SwarmCardArgs | undefined, state: string, output: string | null, t: Copy): string {
  if (meta !== undefined) {
    const base = t('tool.summary', { total: meta.total, succeeded: meta.succeeded, failed: meta.failed })
    return meta.aborted > 0 ? `${base} · ${t('tool.aborted', { count: meta.aborted })}` : base
  }
  const count = args?.items.length ?? 0
  if (state === 'running') return t('tool.running', { count })
  if (state === 'error' && output !== null) return firstLine(output)
  if (state === 'stopped') return t('tool.failed')
  return count > 0 ? t('tool.running', { count }) : t('tool.title')
}

/** Render one spawn_swarm tool call as a compact row with an expandable member report. */
export function SwarmToolCard(props: SwarmToolCardProps) {
  if (props.phase === 'preparing') {
    return (
      <div className="dsh-swarm-card" data-inspect-scope data-tool="spawn_swarm" data-state="preparing">
        <style>{STYLES}</style>
        <DisclosureRow
          icon={SWARM_ICON}
          title={props.t('tool.title')}
          open={false}
          expandable={false}
          onToggle={noop}
          running
          collapsedContent={(
            <>
              <span className="dsh-swarm-dot" data-shimmer-decoration aria-hidden />
              <span className="dsh-swarm-summary"><TextShimmer>{props.t('tool.preparing')}</TextShimmer></span>
            </>
          )}
        />
      </div>
    )
  }
  return <StartedSwarmToolCard {...props} />
}

function StartedSwarmToolCard({ block, inspect, t }: Exclude<SwarmToolCardProps, { phase: 'preparing' }>) {
  const [open, setOpen] = useState(false)
  const toggle = useCallback(() => { setOpen(value => !value) }, [])
  const settled = 'kind' in block
  const rawArgs = settled ? block.call?.argsRaw : block.argsRaw
  const args = parseSwarmArgs(rawArgs)
  const meta = settled ? parseSwarmMeta(block.meta) : undefined
  const output = resultText(block)
  const state = !settled ? 'running' : block.error?.code === 'interrupted' ? 'stopped' : block.isError ? 'error' : 'ok'
  const summary = summaryFor(meta, args, state, output, t)
  const errorText = settled && block.isError ? (output !== null ? firstLine(output) : 'Swarm failed') : null
  return (
    <div className="dsh-swarm-card" data-inspect-scope data-tool="spawn_swarm" data-state={state}>
      <style>{STYLES}</style>
      <DisclosureRow
        icon={SWARM_ICON}
        title={t('tool.title')}
        running={state === 'running'}
        open={open}
        expandable
        expandOnRowClick
        keepContentWhenOpen
        onToggle={toggle}
        collapsedContent={(
          <>
            <span className="dsh-swarm-dot" data-shimmer-decoration aria-hidden />
            <span className={`dsh-swarm-summary${state === 'error' ? ' dsh-swarm-summary-error' : state === 'stopped' ? ' dsh-swarm-summary-stopped' : ''}`}>
              <TextShimmer>{errorText ?? summary}</TextShimmer>
            </span>
          </>
        )}
      >
        <div className="dsh-swarm-body" data-swarm-card-body="">
          <CardBody meta={meta} args={args} settled={settled} state={state} output={output} t={t} />
          {inspect !== undefined ? <InspectButton label={t('tool.inspect')} onClick={inspect} /> : null}
        </div>
      </DisclosureRow>
    </div>
  )
}

function CardBody(props: {
  meta: SwarmCardMeta | undefined
  args: SwarmCardArgs | undefined
  settled: boolean
  state: string
  output: string | null
  t: Copy
}) {
  const { meta, args, settled, output, t } = props
  const sections: ReactNode[] = []
  if (meta !== undefined) {
    if (meta.synthesis !== undefined) {
      sections.push(
        <section className="dsh-swarm-section" key="synthesis">
          <div className="dsh-swarm-heading">{t('tool.synthesis')}</div>
          {meta.synthesis.status === 'completed' ? (
            <>
              {meta.synthesis.report !== undefined ? <pre className="dsh-swarm-pre">{meta.synthesis.report}</pre> : null}
              {meta.synthesis.truncated === true ? <span className="dsh-swarm-muted">{t('tool.synthesisTruncated')}</span> : null}
            </>
          ) : (
            <span className="dsh-swarm-error-text">
              {t('tool.synthesisFailed')}
              {meta.synthesis.error === undefined ? '' : `: ${meta.synthesis.error}`}
            </span>
          )}
        </section>,
      )
    }
    sections.push(
      <section className="dsh-swarm-section" key="members">
        <div className="dsh-swarm-heading">{t('tool.members')}</div>
        {meta.members.length === 0 ? <span className="dsh-swarm-muted">{t('tool.noMembers')}</span> : null}
        {meta.members.map((member) => {
          const task = args?.items[member.index - 1]?.task
          const tags = memberTags(member)
          return (
            <div className="dsh-swarm-item" key={`${member.index}:${member.name}`}>
              <div className="dsh-swarm-item-head">
                <span className="dsh-swarm-name">{`[${member.index}/${meta.total}] ${member.name}`}</span>
                <span className="dsh-swarm-status" data-status={member.status}>{memberStatusLabel(member.status, t)}</span>
                {tags.length > 0 ? <span className="dsh-swarm-tags">{tags.join(' · ')}</span> : null}
              </div>
              {task !== undefined && task.length > 0 ? <span className="dsh-swarm-task">{clipText(task, 240)}</span> : null}
              {member.status === 'completed' ? (
                <span className="dsh-swarm-text">
                  {member.conclusion ?? t('tool.noConclusion')}
                  {member.conclusionTruncated === true ? ` (${t('tool.truncated')})` : ''}
                </span>
              ) : (
                <span className="dsh-swarm-error-text">{member.error ?? memberStatusLabel(member.status, t)}</span>
              )}
            </div>
          )
        })}
      </section>,
    )
    if (meta.boardDigest !== undefined) {
      sections.push(
        <section className="dsh-swarm-section" key="digest">
          <div className="dsh-swarm-heading">{t('tool.digest')}</div>
          <pre className="dsh-swarm-pre">{meta.boardDigest}</pre>
        </section>,
      )
    }
  } else {
    if (args !== undefined && args.items.length > 0) {
      sections.push(
        <section className="dsh-swarm-section" key="items">
          <div className="dsh-swarm-heading">{settled ? t('tool.output') : t('tool.items')}</div>
          {args.items.map((item, index) => {
            const tags = [item.role, item.provider !== undefined && item.model !== undefined ? `${item.provider}/${item.model}` : undefined, item.agentPreset].filter((part): part is string => part !== undefined && part.length > 0)
            return (
              <div className="dsh-swarm-item" key={`${index}:${item.task.slice(0, 32)}`}>
                <div className="dsh-swarm-item-head">
                  <span className="dsh-swarm-name">{item.name ?? `#${index + 1}`}</span>
                  {tags.length > 0 ? <span className="dsh-swarm-tags">{tags.join(' · ')}</span> : null}
                </div>
                <span className="dsh-swarm-task">{item.task}</span>
              </div>
            )
          })}
        </section>,
      )
    }
    if (output !== null) {
      sections.push(
        <section className="dsh-swarm-section" key="output">
          <div className="dsh-swarm-heading">{t('tool.output')}</div>
          <pre className={`dsh-swarm-pre${props.state === 'error' ? ' dsh-swarm-error' : ''}`}>{output}</pre>
        </section>,
      )
    }
  }
  if (sections.length === 0) return <span className="dsh-swarm-muted">{t('tool.preparing')}</span>
  return <>{sections}</>
}
