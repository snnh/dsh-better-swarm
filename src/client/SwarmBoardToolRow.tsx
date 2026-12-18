/** Compact chat rows for member-only Swarm board tools. @module @snnh/dsh-swarm/client/SwarmBoardToolRow */
import { useCallback, useState } from 'react'
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StartedToolCallViewProps, ToolCallViewProps } from '@deepseek-ai/dsh-client-ui-tool/client'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { NS } from './locales.ts'
import { clipText, postKindLabel } from './swarm-activities.ts'

type BoardToolRowProps = ToolCallViewProps & PropsLocale<typeof NS>
const BOARD_ICON = <IconAgentsOutlineRegular size={14} />
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = (): void => undefined

const STYLES = `
.dsh-swarm-board-card { display: flex; flex-direction: column; }
.dsh-swarm-board-dot { flex: none; width: 2px; height: 2px; border-radius: 1px; margin: 0 8px; background: var(--dsw-alias-label-caption); }
.dsh-swarm-board-summary { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--dsh-content-font-size-secondary, 13px); line-height: calc(24px + var(--dsh-content-font-delta, 0px)); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-board-summary-error { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-board-summary-stopped { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-board-body { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 6px 4px; }
.dsh-swarm-board-pre { margin: 0; max-height: 240px; overflow: auto; padding: 8px 10px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-code-block-small); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-board-pre[data-error] { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-board-args { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); white-space: pre-wrap; overflow-wrap: anywhere; }
`

function resultText(block: StartedToolCallViewProps['block']): string | null {
  if (!('kind' in block)) return null
  const parts: string[] = []
  for (const item of block.content) parts.push(item.type === 'text' ? item.text : JSON.stringify(item, null, 2))
  if (parts.length === 0 && block.error !== undefined) parts.push(`${block.error.name}: ${block.error.code}`)
  return parts.join('\n') || null
}

function firstLine(text: string): string {
  const newline = text.indexOf('\n')
  return newline === -1 ? text : text.slice(0, newline)
}

function titleFor(toolName: string, t: BoardToolRowProps['t']): string {
  if (toolName === 'swarm_board_post') return t('board.post.title')
  if (toolName === 'swarm_board_read') return t('board.read.title')
  return t('board.wait.title')
}

function runningSummary(toolName: string, t: BoardToolRowProps['t']): string {
  if (toolName === 'swarm_board_post') return t('board.post.running')
  if (toolName === 'swarm_board_read') return t('board.read.running')
  return t('board.wait.running')
}

function settledSummary(toolName: string, output: string | null, t: BoardToolRowProps['t']): string {
  if (output !== null) return clipText(firstLine(output), 160)
  if (toolName === 'swarm_board_post') return t('board.post.title')
  if (toolName === 'swarm_board_read') return t('board.read.title')
  return t('board.wait.title')
}

function argsText(toolName: string, block: StartedToolCallViewProps['block'], t: BoardToolRowProps['t']): string {
  if (toolName === 'swarm_board_post') {
    const text = block.args.text('text') ?? ''
    const kind = block.args.text('kind')
    const to = block.args.text('to')
    const priority = block.args.text('priority')
    const parts = [kind === undefined ? '' : postKindLabel(kind, t), clipText(text, 240)]
    if (to !== undefined && to.length > 0) parts.push(t('activity.privateTo', { name: to }))
    if (priority === 'high') parts.push(t('activity.priorityHigh'))
    return parts.filter(part => part.length > 0).join(' · ')
  }
  const fields: string[] = []
  const push = (label: string, value: unknown): void => { if (value !== undefined) fields.push(`${label}=${String(value)}`) }
  push('since', block.args.value('since'))
  push('kind', block.args.text('kind'))
  push('from', block.args.text('from'))
  push('to', block.args.text('to'))
  push('mine', block.args.value('mine'))
  push('any', block.args.value('any'))
  push('toMe', block.args.value('toMe'))
  push('timeoutSeconds', block.args.value('timeoutSeconds'))
  return fields.join(' · ')
}

/** Render one Swarm board tool call with a compact summary and recorded output. */
export function SwarmBoardToolRow(props: BoardToolRowProps) {
  if (props.phase === 'preparing') {
    return (
      <div className="dsh-swarm-board-card" data-inspect-scope data-tool={props.toolName} data-state="preparing">
        <style>{STYLES}</style>
        <DisclosureRow
          icon={BOARD_ICON}
          title={titleFor(props.toolName, props.t)}
          open={false}
          expandable={false}
          onToggle={noop}
          running
          collapsedContent={(
            <>
              <span className="dsh-swarm-board-dot" data-shimmer-decoration aria-hidden />
              <span className="dsh-swarm-board-summary"><TextShimmer>{runningSummary(props.toolName, props.t)}</TextShimmer></span>
            </>
          )}
        />
      </div>
    )
  }
  return <StartedBoardToolRow {...props} />
}

function StartedBoardToolRow({ toolName, block, inspect, t }: Exclude<BoardToolRowProps, { phase: 'preparing' }>) {
  const [open, setOpen] = useState(false)
  const toggle = useCallback(() => { setOpen(value => !value) }, [])
  const settled = 'kind' in block
  const state = !settled ? 'running' : block.error?.code === 'interrupted' ? 'stopped' : block.isError ? 'error' : 'ok'
  const output = resultText(block)
  const summary = state === 'running' ? runningSummary(toolName, t) : settledSummary(toolName, output, t)
  const args = argsText(toolName, block, t)
  const title = titleFor(toolName, t)
  return (
    <div className="dsh-swarm-board-card" data-inspect-scope data-tool={toolName} data-state={state}>
      <style>{STYLES}</style>
      <DisclosureRow
        icon={BOARD_ICON}
        title={title}
        running={state === 'running'}
        open={open}
        expandable
        expandOnRowClick
        keepContentWhenOpen
        onToggle={toggle}
        collapsedContent={(
          <>
            <span className="dsh-swarm-board-dot" data-shimmer-decoration aria-hidden />
            <span className={`dsh-swarm-board-summary${state === 'error' ? ' dsh-swarm-board-summary-error' : state === 'stopped' ? ' dsh-swarm-board-summary-stopped' : ''}`}>
              <TextShimmer>{summary}</TextShimmer>
            </span>
          </>
        )}
      >
        <div className="dsh-swarm-board-body" data-swarm-board-body="">
          {args.length > 0 ? <p className="dsh-swarm-board-args">{args}</p> : null}
          {output !== null
            ? <pre className="dsh-swarm-board-pre" data-error={state === 'error' ? '' : undefined}>{output}</pre>
            : <p className="dsh-swarm-board-args">{t('board.noOutput')}</p>}
          {inspect !== undefined ? <InspectButton label={t('board.inspect')} onClick={inspect} /> : null}
        </div>
      </DisclosureRow>
    </div>
  )
}
