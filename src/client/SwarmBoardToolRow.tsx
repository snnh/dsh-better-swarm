/** Compact chat rows for member-only Swarm board tools. @module @snnh/dsh-better-swarm/client/SwarmBoardToolRow */
import { useCallback, useState } from 'react'
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StartedToolCallViewProps, ToolCallViewProps } from '@deepseek-ai/dsh-client-ui-tool/client'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { NS } from './locales.ts'
import { clipText, postKindLabel } from './swarm-activities.ts'
import { firstLine, isStoppedMeta, resultText } from './card-model.ts'
import css from './SwarmBoardToolRow.module.css'

type BoardToolRowProps = ToolCallViewProps & PropsLocale<typeof NS>
type BoardState = 'preparing' | 'running' | 'error' | 'stopped' | 'ok'
const BOARD_ICON = <IconAgentsOutlineRegular size={14} />
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = (): void => undefined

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

function stateStatus(state: BoardState, t: BoardToolRowProps['t']): string {
  if (state === 'preparing') return t('board.state.preparing')
  if (state === 'running') return t('board.state.running')
  if (state === 'error') return t('board.state.failed')
  if (state === 'stopped') return t('board.state.stopped')
  return ''
}

function settledSummary(toolName: string, state: BoardState, output: string | null, t: BoardToolRowProps['t']): string {
  if (output !== null) {
    const line = firstLine(output)
    if (toolName === 'swarm_board_post') {
      const match = /^posted (\S+)/.exec(line)
      if (match?.[1] !== undefined) return t('board.post.summary', { id: match[1] })
    }
    if (toolName === 'swarm_wait') {
      if (line.startsWith('(timeout)')) return t('board.wait.timeout')
      if (line.startsWith('(terminal)')) return t('board.wait.terminal')
      if (line.startsWith('(offset=')) return t('board.wait.summary')
      return t('board.wait.hit')
    }
    if (toolName === 'swarm_board_read' && (line.startsWith('(board is empty)') || line.startsWith('(no new entries'))) {
      return t('board.read.summary')
    }
    return clipText(line, 160)
  }
  if (state === 'error') return t('board.state.failed')
  if (state === 'stopped') return t('board.state.stopped')
  return t('board.noOutput')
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
    if (block.args.value('direct') === true) parts.push(t('board.post.direct'))
    return parts.filter(part => part.length > 0).join(' · ')
  }
  if (toolName === 'swarm_wait') {
    const parts: string[] = []
    const from = block.args.text('from')
    if (from !== undefined && from.length > 0) parts.push(t('board.wait.from', { name: from }))
    if (block.args.value('any') === true) parts.push(t('board.wait.any'))
    const since = block.args.value('since')
    if (since !== undefined) parts.push(`since=${String(since)}`)
    const timeoutSeconds = block.args.value('timeoutSeconds')
    if (timeoutSeconds !== undefined) parts.push(`timeoutSeconds=${String(timeoutSeconds)}`)
    return parts.join(' · ')
  }
  const fields: string[] = []
  const push = (label: string, value: unknown): void => { if (value !== undefined) fields.push(`${label}=${String(value)}`) }
  push('since', block.args.value('since'))
  const kind = block.args.text('kind')
  if (kind !== undefined) fields.push(postKindLabel(kind, t))
  push('from', block.args.text('from'))
  push('to', block.args.text('to'))
  push('mine', block.args.value('mine'))
  return fields.join(' · ')
}

/** Render one Swarm board tool call with a compact summary and recorded output. */
export function SwarmBoardToolRow(props: BoardToolRowProps) {
  const t = props.t
  if (props.phase === 'preparing') {
    return (
      <div className={css.card} data-inspect-scope data-tool={props.toolName} data-state="preparing">
        <span className={css.visuallyHidden}>{stateStatus('preparing', t)}</span>
        <DisclosureRow
          icon={BOARD_ICON}
          title={titleFor(props.toolName, t)}
          open={false}
          expandable={false}
          onToggle={noop}
          running
          collapsedContent={(
            <>
              <span className={css.dot} data-shimmer-decoration aria-hidden />
              <span className={css.summary}><TextShimmer>{runningSummary(props.toolName, t)}</TextShimmer></span>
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
  const state: BoardState = !settled ? 'running'
    : block.error?.code === 'interrupted' ? 'stopped'
      : block.isError || isStoppedMeta(block.meta) ? 'error'
        : 'ok'
  const output = resultText(block)
  const summary = state === 'running' ? runningSummary(toolName, t) : settledSummary(toolName, state, output, t)
  const args = argsText(toolName, block, t)
  const title = titleFor(toolName, t)
  const status = stateStatus(state, t)
  return (
    <div className={css.card} data-inspect-scope data-tool={toolName} data-state={state}>
      {status.length > 0 ? <span className={css.visuallyHidden}>{status}</span> : null}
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
            <span className={css.dot} data-shimmer-decoration aria-hidden />
            <span className={css.summary}>
              <TextShimmer>{summary}</TextShimmer>
            </span>
          </>
        )}
      >
        <div className={css.body} data-swarm-board-body="">
          {args.length > 0 ? <p className={css.args}>{args}</p> : null}
          {output !== null
            ? <pre className={css.pre} data-error={state === 'error' ? '' : undefined}>{output}</pre>
            : <p className={css.muted}>{t('board.noOutput')}</p>}
          {inspect !== undefined ? <InspectButton label={t('board.inspect')} onClick={inspect} /> : null}
        </div>
      </DisclosureRow>
    </div>
  )
}
