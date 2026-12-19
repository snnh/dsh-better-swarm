/** Chat tool card for spawn_swarm. @module @snnh/dsh-better-swarm/client/SwarmToolCard */
import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives'
import type { ToolCallViewProps } from '@deepseek-ai/dsh-client-ui-tool/client'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { SwarmKey, NS } from './locales.ts'
import { clipText, memberStatusLabel } from './swarm-activities.ts'
import { firstLine, isStoppedMeta, parseSwarmArgs, parseSwarmMeta, resultText } from './card-model.ts'
import type { SwarmCardArgs, SwarmCardMeta } from './card-model.ts'
import css from './SwarmToolCard.module.css'

type Copy = (key: SwarmKey, params?: Record<string, string | number>) => string
type SwarmToolCardProps = ToolCallViewProps & PropsLocale<typeof NS>
type CardState = 'preparing' | 'running' | 'error' | 'stopped' | 'ok'

const SWARM_ICON = <IconAgentsOutlineRegular size={14} />
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = (): void => undefined

function memberTags(member: SwarmCardMeta['members'][number]): string[] {
  return [member.role, `${member.provider}/${member.model}`].filter((part): part is string => part !== undefined && part.length > 0)
}

function stateStatus(state: CardState, t: Copy): string | null {
  switch (state) {
    case 'preparing': return t('tool.preparing')
    case 'running': return t('tool.state.running')
    case 'error': return t('tool.failed')
    case 'stopped': return t('tool.stopped')
    default: return null
  }
}

function summaryFor(meta: SwarmCardMeta | undefined, args: SwarmCardArgs | undefined, state: CardState, output: string | null, t: Copy): string {
  if (meta !== undefined) {
    const base = t('tool.summary', { total: meta.total, succeeded: meta.succeeded, failed: meta.failed })
    return meta.aborted > 0 ? `${base} · ${t('tool.aborted', { count: meta.aborted })}` : base
  }
  if (state === 'running') {
    const count = args?.items.length ?? 0
    return count > 0 ? t('tool.running', { count }) : t('tool.preparing')
  }
  if (state === 'error') return output !== null ? clipText(firstLine(output), 160) : t('tool.failed')
  if (state === 'stopped') return t('tool.stopped')
  if (output !== null) return clipText(firstLine(output), 160)
  return t('tool.empty')
}

function bodyFallback(state: CardState, t: Copy): string {
  if (state === 'error') return t('tool.failed')
  if (state === 'stopped') return t('tool.stopped')
  if (state === 'ok') return t('tool.empty')
  return t('tool.preparing')
}

/** Render one spawn_swarm tool call as a compact row with an expandable member report. */
export function SwarmToolCard(props: SwarmToolCardProps) {
  const t = props.t
  if (props.phase === 'preparing') {
    return (
      <div className={css.card} data-inspect-scope data-tool="spawn_swarm" data-state="preparing">
        <span className={css.visuallyHidden}>{t('tool.preparing')}</span>
        <DisclosureRow
          icon={SWARM_ICON}
          title={t('tool.title')}
          open={false}
          expandable={false}
          onToggle={noop}
          running
          collapsedContent={(
            <>
              <span className={css.dot} data-shimmer-decoration aria-hidden />
              <span className={css.summary}><TextShimmer>{t('tool.preparing')}</TextShimmer></span>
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
  const state: CardState = !settled ? 'running'
    : block.error?.code === 'interrupted' ? 'stopped'
      : block.isError || isStoppedMeta(block.meta) ? 'error'
        : 'ok'
  const summary = summaryFor(meta, args, state, output, t)
  const summaryText = state === 'error' && output !== null && meta === undefined ? firstLine(output) : summary
  const status = stateStatus(state, t)
  return (
    <div className={css.card} data-inspect-scope data-tool="spawn_swarm" data-state={state}>
      {status !== null ? <span className={css.visuallyHidden}>{status}</span> : null}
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
            <span className={css.dot} data-shimmer-decoration aria-hidden />
            <span className={css.summary}>
              <TextShimmer>{summaryText}</TextShimmer>
            </span>
          </>
        )}
      >
        <div className={css.body} data-swarm-card-body="">
          <CardBody meta={meta} args={args} state={state} output={output} t={t} />
          {inspect !== undefined ? <InspectButton label={t('tool.inspect')} onClick={inspect} /> : null}
        </div>
      </DisclosureRow>
    </div>
  )
}

function CardBody(props: {
  meta: SwarmCardMeta | undefined
  args: SwarmCardArgs | undefined
  state: CardState
  output: string | null
  t: Copy
}) {
  const { meta, args, state, output, t } = props
  const { copied, onCopy } = useClipboardCopy(meta?.synthesis?.report ?? '')
  const sections: ReactNode[] = []
  if (meta !== undefined) {
    if (meta.synthesis !== undefined) {
      sections.push(
        <section className={css.section} key="synthesis">
          <div className={css.heading}>{t('tool.synthesis')}</div>
          {meta.synthesis.status === 'completed' ? (
            <>
              {meta.synthesis.report !== undefined ? <pre className={css.pre}>{meta.synthesis.report}</pre> : <span className={css.muted}>{t('tool.noReport')}</span>}
              <div className={css.metaRow}>
                {meta.synthesis.turns !== undefined || meta.synthesis.usage !== undefined
                  ? <span className={css.muted}>{t('tool.synthesisMeta', { turns: meta.synthesis.turns ?? 1, input: meta.synthesis.usage?.inputTokens ?? 0, output: meta.synthesis.usage?.outputTokens ?? 0 })}</span>
                  : null}
                {meta.synthesis.report !== undefined
                  ? <button type="button" className={css.copyButton} onClick={onCopy}>{copied ? t('tool.copied') : t('tool.copyReport')}</button>
                  : null}
              </div>
              {meta.synthesis.truncated === true ? <span className={css.muted}>{t('tool.synthesisTruncated')}</span> : null}
            </>
          ) : (
            <span className={css.errorText}>
              {meta.synthesis.error === undefined ? t('tool.synthesisFailed') : `${t('tool.synthesisFailed')}: ${meta.synthesis.error}`}
            </span>
          )}
        </section>,
      )
    }
    sections.push(
      <section className={css.section} key="members">
        <div className={css.heading}>{t('tool.members')}</div>
        {meta.members.length === 0 ? <span className={css.muted}>{t('tool.noMembers')}</span> : null}
        {meta.members.map((member) => {
          const task = args?.items[member.index - 1]?.task
          const tags = memberTags(member)
          const statusValue = ['completed', 'failed', 'aborted'].includes(member.status) ? member.status : 'unknown'
          return (
            <div className={css.item} key={`${member.index}:${member.name}`}>
              <div className={css.itemHead}>
                <span className={css.name}>{`[${member.index}/${meta.total}] ${member.name}`}</span>
                <span className={css.status} data-status={statusValue}>{memberStatusLabel(member.status, t)}</span>
                {tags.length > 0 ? <span className={css.tags}>{tags.join(' · ')}</span> : null}
                {member.turns !== undefined || member.toolsUsed !== undefined
                  ? <span className={css.tags}>{t('tool.progress', { turns: member.turns ?? 0, tools: member.toolsUsed ?? 0 })}</span>
                  : null}
              </div>
              {task !== undefined && task.length > 0 ? <span className={css.task}>{clipText(task, 240)}</span> : null}
              {member.status === 'completed' ? (
                <span className={css.text}>
                  {member.conclusion ?? t('tool.noConclusion')}
                  {member.conclusionTruncated === true ? ` (${t('tool.truncated')})` : ''}
                </span>
              ) : (
                <span className={css.errorText}>{member.error ?? memberStatusLabel(member.status, t)}</span>
              )}
            </div>
          )
        })}
      </section>,
    )
    if (meta.boardDigest !== undefined) {
      sections.push(
        <section className={css.section} key="digest">
          <div className={css.heading}>{t('tool.digest')}</div>
          <pre className={css.pre}>{meta.boardDigest}</pre>
        </section>,
      )
    }
  } else {
    if (args !== undefined && args.items.length > 0) {
      sections.push(
        <section className={css.section} key="items">
          <div className={css.heading}>{t('tool.items')}</div>
          {args.items.map((item, index) => {
            const tags = [item.role, item.provider !== undefined && item.model !== undefined ? `${item.provider}/${item.model}` : undefined, item.agentPreset].filter((part): part is string => part !== undefined && part.length > 0)
            return (
              <div className={css.item} key={`${index}:${item.task}`}>
                <div className={css.itemHead}>
                  <span className={css.name}>{item.name ?? `#${index + 1}`}</span>
                  {tags.length > 0 ? <span className={css.tags}>{tags.join(' · ')}</span> : null}
                </div>
                <span className={css.task}>{item.task}</span>
              </div>
            )
          })}
        </section>,
      )
    }
    if (output !== null) {
      sections.push(
        <section className={css.section} key="output">
          <div className={css.heading}>{t('tool.output')}</div>
          <pre className={css.pre} data-error={state === 'error' ? '' : undefined}>{output}</pre>
        </section>,
      )
    }
  }
  if (sections.length === 0) return <span className={css.muted}>{bodyFallback(state, t)}</span>
  return <>{sections}</>
}
