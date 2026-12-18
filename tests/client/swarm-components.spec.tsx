// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { PartialArguments } from '@deepseek-ai/dsh-util-values'
import { en, zh } from '../../src/client/locales.ts'
import type { SwarmKey } from '../../src/client/locales.ts'
import { SwarmBoardToolRow } from '../../src/client/SwarmBoardToolRow.tsx'
import { SwarmModePane, SwarmModeToggle } from '../../src/client/SwarmModeToggle.tsx'
import type { SwarmModePaneProps, SwarmModeToggleProps } from '../../src/client/SwarmModeToggle.tsx'
import { SwarmActivityContent } from '../../src/client/SwarmPanel.tsx'
import type { SwarmActivityContentProps } from '../../src/client/SwarmPanel.tsx'
import { SwarmToolCard } from '../../src/client/SwarmToolCard.tsx'
import type { SwarmProjectionView } from '../../src/swarm-types.ts'

afterEach(() => { cleanup() })

const rawT = (key: SwarmKey, params: Record<string, string | number> = {}): string => {
  let text: string = en[key]
  for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
  return text
}
const rawZhT = (key: SwarmKey, params: Record<string, string | number> = {}): string => {
  let text: string = zh[key]
  for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
  return text
}
const t = rawT as never

function view(mode = true): SwarmProjectionView {
  return {
    mode,
    swarms: [
      {
        id: 'sw-1a2b3c4d',
        createdAt: 100,
        updatedAt: 200,
        members: [
          { index: 1, name: 'alpha', provider: 'mock', model: 'm1', taskExcerpt: 'inspect parser', status: 'completed', startedAt: 100, endedAt: 150 },
          { index: 2, name: 'beta', provider: 'mock', model: 'm2', taskExcerpt: 'review tests', status: 'failed', startedAt: 120, endedAt: 180, reason: 'boom' },
        ],
        posts: [
          { id: 'p_1', seq: 1, ts: '2026-12-18T04:00:00.000Z', from: 'alpha', text: 'found one issue', kind: 'finding', priority: 'normal' },
          { id: 'p_2', seq: 2, ts: '2026-12-18T04:01:00.000Z', from: 'beta', text: 'secret note', kind: 'question', priority: 'high', to: 'alpha' },
        ],
        digest: 'Board: sw-1a2b3c4d',
        outcome: 'completed',
        endedAt: 200,
        synthesis: { status: 'completed', report: 'summary report', provider: 'mock', model: 'm1' },
      },
    ],
  }
}

type CardProps = Parameters<typeof SwarmToolCard>[0]
type BoardProps = Parameters<typeof SwarmBoardToolRow>[0]

type Overrides = Record<string, unknown>

function baseModeProps(overrides: Overrides = {}): SwarmModeToggleProps {
  return {
    sessionId: 'root',
    locked: false,
    dismiss: () => undefined,
    reportFailure: () => undefined,
    openPane: () => undefined,
    useSession: (selector: (value: { subagent: null }) => unknown) => selector({ subagent: null }),
    useSessions: (selector: (value: { byId: Record<string, unknown> }) => unknown) => selector({ byId: {} }),
    useProjection: () => view(false),
    t,
    ...overrides,
  } as never
}

function basePaneProps(overrides: Overrides = {}): SwarmModePaneProps {
  return {
    sessionId: 'root',
    locked: false,
    dismiss: () => undefined,
    reportFailure: () => undefined,
    selectSwarmMode: async () => null,
    useSession: (selector: (value: { subagent: null }) => unknown) => selector({ subagent: null }),
    useSessions: (selector: (value: { byId: Record<string, unknown> }) => unknown) => selector({ byId: {} }),
    useProjection: () => view(false),
    t,
    ...overrides,
  } as never
}

function cardProps(block: unknown, phase: CardProps['phase'] = 'result'): CardProps {
  return { phase, toolName: 'spawn_swarm', block, t } as never
}

function boardRowProps(toolName: string, block: unknown, phase: BoardProps['phase'] = 'result'): BoardProps {
  return { phase, toolName, block, t } as never
}

function cardBlock(overrides: Record<string, unknown> = {}) {
  const argsRaw = JSON.stringify({ prompt_template: 'Do {{item}}', items: ['TASK-A', 'TASK-B'] })
  return {
    kind: 'tool-result', seq: 1, time: 1, callId: 'c1', callTime: null, subCalls: [],
    name: 'spawn_swarm',
    argsRaw,
    args: PartialArguments.fromText(argsRaw),
    call: { name: 'spawn_swarm', argsRaw },
    content: [{ type: 'text', text: 'plain output' }],
    isError: false,
    ...overrides,
  }
}

function errorBlock(contentText: string) {
  return cardBlock({ content: [{ type: 'text', text: contentText }], isError: true, error: { name: 'SwarmError', code: 'SWARM_ALL_FAILED' } })
}

function metaBlock(meta: unknown, overrides: Record<string, unknown> = {}) {
  return cardBlock({ meta, ...overrides })
}

describe('Swarm Client components', () => {
  it('renders the model-menu summary for a root session and hides it for subagents', () => {
    const root = render(<SwarmModeToggle {...baseModeProps()} />)
    const row = root.getByRole('menuitem')
    expect(row.getAttribute('data-model-menu-pane')).toBe('swarm')
    expect(row.textContent).toContain('Better Swarm')
    expect(row.textContent).toContain('Off')
    expect(row.querySelector('svg[data-icon="chevron-right"]')).not.toBeNull()
    root.unmount()

    const listed = render(<SwarmModeToggle {...baseModeProps({
      useSessions: (selector: (value: { byId: Record<string, unknown> }) => unknown) => selector({ byId: { root: { origin: 'subagent' } } }),
    })} />)
    expect(listed.container.innerHTML).toBe('')
    listed.unmount()

    const child = render(<SwarmModeToggle {...baseModeProps({
      useSession: (selector: (value: { subagent: { name: string } }) => unknown) => selector({ subagent: { name: 'alpha' } }),
    })} />)
    expect(child.container.innerHTML).toBe('')
  })

  it('opens the swarm pane from the summary and reports projection availability', () => {
    const panes: Array<{ key: string; title: string }> = []
    const rendered = render(<SwarmModeToggle {...baseModeProps({ openPane: (pane: { key: string; title: string }) => { panes.push(pane) } })} />)
    fireEvent.click(rendered.getByRole('menuitem'))
    expect(panes).toEqual([{ key: 'swarm', title: 'Better Swarm' }])
    rendered.unmount()

    const missing = render(<SwarmModeToggle {...baseModeProps({ useProjection: () => undefined })} />)
    expect(missing.container.innerHTML).toBe('')
    missing.unmount()

    const locked = render(<SwarmModeToggle {...baseModeProps({ locked: true })} />)
    expect((locked.getByRole('menuitem') as HTMLButtonElement).disabled).toBe(true)
  })

  it('renders the pane switch, applies pending state, and reports failures', async () => {
    const selected: Array<[string, boolean]> = []
    let failNext = false
    const reportFailure = (message: string): void => { selected.push([`failure:${message}`, false]) }
    const props = basePaneProps({
      reportFailure,
      selectSwarmMode: async (enabled: boolean) => {
        selected.push(['toggle', enabled])
        if (failNext) { failNext = false; return 'boom' }
        return null
      },
    })
    const rendered = render(<SwarmModePane {...props} />)
    const switchButton = rendered.getByRole('switch')
    expect(switchButton.getAttribute('aria-checked')).toBe('false')
    expect(switchButton.getAttribute('aria-label')).toBe('Better Swarm')
    expect(switchButton.getAttribute('aria-describedby')).toBeTruthy()
    expect(rendered.container.textContent).toContain('When on, agents in this session can start parallel swarms')
    await act(async () => { fireEvent.click(switchButton) })
    expect(selected).toEqual([['toggle', true]])
    failNext = true
    await act(async () => { fireEvent.click(switchButton) })
    expect(selected).toEqual([['toggle', true], ['toggle', true], ['failure:Could not change Swarm mode: boom', false]])
    rendered.unmount()

    const locked = render(<SwarmModePane {...basePaneProps({ locked: true })} />)
    expect((locked.getByRole('switch') as HTMLButtonElement).disabled).toBe(true)
    locked.unmount()

    const child = render(<SwarmModePane {...basePaneProps({
      useSession: (selector: (value: { subagent: { name: string } }) => unknown) => selector({ subagent: { name: 'alpha' } }),
    })} />)
    expect(child.container.innerHTML).toBe('')
  })

  it('renders the pane in Chinese and distinguishes rejected promises', async () => {
    const failures: string[] = []
    const props = basePaneProps({
      t: rawZhT as never,
      reportFailure: (message: string) => { failures.push(message) },
      selectSwarmMode: async () => { throw new Error('network down') },
      useProjection: () => view(true),
    })
    const rendered = render(<SwarmModePane {...props} />)
    const switchButton = rendered.getByRole('switch')
    expect(switchButton.getAttribute('aria-checked')).toBe('true')
    expect(rendered.container.textContent).toContain('Swarm 并行子代理')
    expect(rendered.container.textContent).toContain('已开启')
    await act(async () => { fireEvent.click(switchButton) })
    expect(failures).toEqual(['无法切换 Swarm 模式：network down'])
  })

  it('renders expanded Swarm board details with members, posts, private label, synthesis, and digest', () => {
    const props = {
      itemId: 'sw-1a2b3c4d',
      useProjection: () => view(),
      t,
    } as never as SwarmActivityContentProps
    const rendered = render(<SwarmActivityContent {...props} />)
    const text = rendered.container.textContent ?? ''
    expect(text).toContain('1. alpha')
    expect(text).toContain('failed')
    expect(text).toContain('boom')
    expect(text).toContain('found one issue')
    expect(text).toContain('private to alpha')
    expect(text).toContain('urgent')
    expect(text).toContain('summary report')
    expect(text).toContain('Board: sw-1a2b3c4d')
  })

  it('localizes panel timestamps, truncates posts, and handles missing synthesis and unknown members', () => {
    const longPost = 'p'.repeat(2500)
    const board = view().swarms[0]!
    const props = {
      itemId: board.id,
      useProjection: () => ({
        mode: true,
        swarms: [{
          ...board,
          members: [
            { ...board.members[0]!, status: 'mystery' as never },
            ...Array.from({ length: 11 }, (_, index) => ({ ...board.members[1]!, index: index + 2, name: `member${index}` })),
          ],
          posts: Array.from({ length: 12 }, (_, index) => ({
            id: `p_${index}`, seq: index + 1, ts: '2026-12-18T04:00:00.000Z', from: 'alpha', text: index === 11 ? longPost : `post ${index}`, kind: 'finding', priority: 'normal',
          })),
          synthesis: { status: 'completed', provider: 'mock', model: 'm1' },
        }],
      }),
      t,
    } as never as SwarmActivityContentProps
    const rendered = render(<SwarmActivityContent {...props} />)
    const text = rendered.container.textContent ?? ''
    expect(text).toContain('unknown')
    expect(text).toContain('2 earlier posts omitted')
    expect(text).toContain('No report returned')
    expect(text).toContain('2026')
    expect(text).not.toContain('p'.repeat(2001))
  })

  it('renders synthesis failure with the localized unknown error fallback', () => {
    const board = view().swarms[0]!
    const props = {
      itemId: board.id,
      useProjection: () => ({ mode: true, swarms: [{ ...board, synthesis: { status: 'failed', provider: 'mock', model: 'm1' } }] }),
      t,
    } as never as SwarmActivityContentProps
    const rendered = render(<SwarmActivityContent {...props} />)
    expect(rendered.container.textContent).toContain('Synthesis failed: unknown error')
  })

  it('renders a projection failure row when the swarm view failed', () => {
    const props = {
      itemId: '__swarm_failure__',
      useProjection: () => ({ mode: true, swarms: [], failure: 'bad checkpoint' } as SwarmProjectionView),
      t,
    } as never as SwarmActivityContentProps
    const rendered = render(<SwarmActivityContent {...props} />)
    expect(rendered.container.textContent).toContain('Swarm projection failed: bad checkpoint')
  })

  it('renders spawn_swarm card sections from persisted metadata after expanding', () => {
    const meta = {
      version: 1,
      swarmId: 'sw-1a2b3c4d',
      total: 2,
      succeeded: 1,
      failed: 1,
      aborted: 0,
      members: [{ index: 1, name: 'alpha', status: 'completed', provider: 'mock', model: 'm1', conclusion: 'alpha done' }],
      boardDigest: 'Board: sw-1a2b3c4d',
      synthesis: { status: 'completed', report: 'merged report', provider: 'mock', model: 'm1' },
    }
    const props = { phase: 'result', toolName: 'spawn_swarm', block: metaBlock(meta), t } as never as CardProps
    const rendered = render(<SwarmToolCard {...props} />)
    const rootText = rendered.container.textContent ?? ''
    expect(rootText).toContain('2 members · 1 succeeded · 1 failed')
    fireEvent.click(rendered.getByText('Better Swarm'))
    const expanded = rendered.container.textContent ?? ''
    expect(expanded).toContain('merged report')
    expect(expanded).toContain('[1/2] alpha')
    expect(expanded).toContain('alpha done')
    expect(expanded).toContain('TASK-A')
    expect(expanded).toContain('Board: sw-1a2b3c4d')
    expect(rendered.container.querySelector('[data-state="ok"]')).not.toBeNull()
  })

  it('supports keyboard expansion on the card row', () => {
    const props = { phase: 'result', toolName: 'spawn_swarm', block: cardBlock(), t } as never as CardProps
    const rendered = render(<SwarmToolCard {...props} />)
    const row = rendered.getByRole('button')
    expect(row.getAttribute('aria-expanded')).toBe('false')
    fireEvent.keyDown(row, { key: 'Enter' })
    expect(row.getAttribute('aria-expanded')).toBe('true')
    fireEvent.keyDown(row, { key: ' ' })
    expect(row.getAttribute('aria-expanded')).toBe('false')
  })

  it('renders error summaries for failed spawn_swarm calls without metadata', () => {
    const props = { phase: 'result', toolName: 'spawn_swarm', block: errorBlock('all 2 swarm members failed\n[1/2] alpha failed'), t } as never as CardProps
    const rendered = render(<SwarmToolCard {...props} />)
    expect(rendered.container.textContent).toContain('all 2 swarm members failed')
    expect(rendered.container.querySelector('[data-state="error"]')).not.toBeNull()
    fireEvent.click(rendered.getByText('Better Swarm'))
    expect(rendered.container.textContent).toContain('all 2 swarm members failed')
  })

  it('renders the preparing and running states for spawn_swarm', () => {
    const preparing = { phase: 'preparing', toolName: 'spawn_swarm', block: { phase: 'preparing', callId: 'c1', name: 'spawn_swarm', turn: 1, step: 1, time: 1, subCalls: [], args: PartialArguments.fromText('') }, t } as never as CardProps
    const renderedPreparing = render(<SwarmToolCard {...preparing} />)
    expect(renderedPreparing.container.querySelector('[data-state="preparing"]')).not.toBeNull()
    expect(renderedPreparing.container.textContent).toContain('Preparing swarm…')
    renderedPreparing.unmount()

    const argsRaw = JSON.stringify({ prompt_template: 'Do {{item}}', items: [{ task: 'first' }, { task: 'second' }] })
    const starting = { phase: 'start', toolName: 'spawn_swarm', block: { phase: 'start', callId: 'c1', name: 'spawn_swarm', turn: 1, step: 1, time: 1, subCalls: [], argsRaw, args: PartialArguments.fromText(argsRaw) }, t } as never as CardProps
    const renderedStarting = render(<SwarmToolCard {...starting} />)
    expect(renderedStarting.container.querySelector('[data-state="running"]')).not.toBeNull()
    expect(renderedStarting.container.textContent).toContain('2 members running')
    fireEvent.click(renderedStarting.getByText('Better Swarm'))
    expect(renderedStarting.container.textContent).toContain('Items')
    expect(renderedStarting.container.textContent).not.toContain('Output')
  })

  it('handles stopped, meta.stopped, and interrupted states', () => {
    const interrupted = cardBlock({ content: [], isError: false, error: { name: 'SwarmError', code: 'interrupted' } })
    const renderedInterrupted = render(<SwarmToolCard {...cardProps(interrupted)} />)
    expect(renderedInterrupted.container.querySelector('[data-state="stopped"]')).not.toBeNull()
    expect(renderedInterrupted.container.textContent).toContain('Swarm stopped')
    renderedInterrupted.unmount()

    const stoppedMeta = metaBlock(undefined, { content: [], isError: false })
    const renderedStopped = render(<SwarmToolCard {...cardProps(stoppedMeta)} />)
    expect(renderedStopped.container.querySelector('[data-state="ok"]')).not.toBeNull()
    renderedStopped.unmount()

    const markedStopped = cardBlock({ content: [], isError: false, meta: { stopped: true } })
    const renderedMarked = render(<SwarmToolCard {...cardProps(markedStopped)} />)
    expect(renderedMarked.container.querySelector('[data-state="error"]')).not.toBeNull()
    expect(renderedMarked.container.textContent).toContain('Swarm failed')
    renderedMarked.unmount()

    const okNoMeta = cardBlock()
    const renderedOk = render(<SwarmToolCard {...cardProps(okNoMeta)} />)
    expect(renderedOk.container.querySelector('[data-state="ok"]')).not.toBeNull()
    expect(renderedOk.container.textContent).not.toContain('Preparing')
    fireEvent.click(renderedOk.getByText('Better Swarm'))
    expect(renderedOk.container.textContent).toContain('plain output')
    renderedOk.unmount()

    const emptyOk = cardBlock({ content: [] })
    const renderedEmpty = render(<SwarmToolCard {...cardProps(emptyOk)} />)
    fireEvent.click(renderedEmpty.getByText('Better Swarm'))
    expect(renderedEmpty.container.textContent).toContain('No output')
  })

  it('handles malformed metadata, empty member results, missing synthesis report, and error-only results', () => {
    const meta = {
      version: 1,
      swarmId: 'sw-1',
      total: 1,
      succeeded: 0,
      failed: 1,
      aborted: 0,
      members: [],
      synthesis: { status: 'completed', provider: 'mock', model: 'm1' },
    }
    const props = cardProps(metaBlock(meta))
    const rendered = render(<SwarmToolCard {...props} />)
    fireEvent.click(rendered.getByText('Better Swarm'))
    expect(rendered.container.textContent).toContain('No report returned')
    expect(rendered.container.textContent).toContain('No member results')
    rendered.unmount()

    const malformed = { ...meta, version: 2 }
    const renderedMalformed = render(<SwarmToolCard {...cardProps(metaBlock(malformed))} />)
    fireEvent.click(renderedMalformed.getByText('Better Swarm'))
    expect(renderedMalformed.container.textContent).toContain('plain output')
    expect(renderedMalformed.container.textContent).toContain('Items')
    renderedMalformed.unmount()

    const errorOnly = cardBlock({ content: [] })
    const renderedErrorOnly = render(<SwarmToolCard {...cardProps(errorOnly)} />)
    expect(renderedErrorOnly.container.querySelector('[data-state="ok"]')).not.toBeNull()

    const emptyOutputFail = cardBlock({ content: [], isError: true, error: { name: 'SwarmError', code: 'SWARM_ALL_FAILED' } })
    const renderedFail = render(<SwarmToolCard {...cardProps(emptyOutputFail)} />)
    expect(renderedFail.container.textContent).toContain('Swarm failed')
  })

  it('renders abandoned metadata and fallback summaries for missing output', () => {
    const meta = {
      version: 1,
      swarmId: 'sw-1',
      total: 1,
      succeeded: 0,
      failed: 0,
      aborted: 1,
      members: [{ index: 1, name: 'alpha', status: 'aborted', provider: 'mock', model: 'm1', error: 'cancelled' }],
      synthesis: { status: 'failed', error: 'synth boom', provider: 'mock', model: 'm1' },
    }
    const props = cardProps(metaBlock(meta))
    const rendered = render(<SwarmToolCard {...props} />)
    expect(rendered.container.textContent).toContain('1 aborted')
    fireEvent.click(rendered.getByText('Better Swarm'))
    expect(rendered.container.textContent).toContain('cancelled')
    expect(rendered.container.textContent).toContain('synth boom')
  })

  it('renders compact board tool rows with localized summaries, arguments, and output', () => {
    const postArgsJson = JSON.stringify({ text: 'found A', kind: 'finding' })
    const postProps = {
      phase: 'result',
      toolName: 'swarm_board_post',
      block: {
        kind: 'tool-result', seq: 1, time: 1, callId: 'c1', callTime: null, subCalls: [],
        name: 'swarm_board_post',
        args: PartialArguments.fromText(postArgsJson),
        call: { name: 'swarm_board_post', argsRaw: postArgsJson },
        content: [{ type: 'text', text: 'posted p_1 (offset=1)' }],
        isError: false,
      },
      t,
    } as never as BoardProps
    const post = render(<SwarmBoardToolRow {...postProps} />)
    expect(post.container.textContent).toContain('Posted p_1 to swarm board')
    fireEvent.click(post.getByText('Post to swarm board'))
    expect(post.container.textContent).toContain('finding · found A')
    expect(post.container.textContent).toContain('posted p_1 (offset=1)')
    post.unmount()

    const readArgsJson = JSON.stringify({ since: 2, from: 'alpha', kind: 'decision' })
    const readProps = {
      phase: 'result',
      toolName: 'swarm_board_read',
      block: {
        kind: 'tool-result', seq: 1, time: 1, callId: 'c2', callTime: null, subCalls: [],
        name: 'swarm_board_read',
        args: PartialArguments.fromText(readArgsJson),
        call: { name: 'swarm_board_read', argsRaw: readArgsJson },
        content: [{ type: 'text', text: '(board is empty)' }],
        isError: false,
      },
      t,
    } as never as BoardProps
    const read = render(<SwarmBoardToolRow {...readProps} />)
    expect(read.container.textContent).toContain('Swarm board read')
    fireEvent.click(read.getByText('Read swarm board'))
    expect(read.container.textContent).toContain('since=2 · decision · from=alpha')
    read.unmount()

    const waitArgsJson = JSON.stringify({ from: 'alpha', since: 4, timeoutSeconds: 30 })
    const waitProps = {
      phase: 'result',
      toolName: 'swarm_wait',
      block: {
        kind: 'tool-result', seq: 1, time: 1, callId: 'c3', callTime: null, subCalls: [],
        name: 'swarm_wait',
        args: PartialArguments.fromText(waitArgsJson),
        call: { name: 'swarm_wait', argsRaw: waitArgsJson },
        content: [{ type: 'text', text: '(timeout) note\n(offset=4)' }],
        isError: false,
      },
      t,
    } as never as BoardProps
    const wait = render(<SwarmBoardToolRow {...waitProps} />)
    expect(wait.container.textContent).toContain('Timed out')
    fireEvent.click(wait.getByText('Wait for swarm'))
    expect(wait.container.textContent).toContain('from alpha')
    expect(wait.container.textContent).toContain('since=4')
    expect(wait.container.textContent).toContain('timeoutSeconds=30')
    wait.unmount()

    const waitBlock = { ...(waitProps.block as never as Record<string, unknown>) }
    const terminalProps = boardRowProps('swarm_wait', { ...waitBlock, content: [{ type: 'text', text: '(terminal) done\n(offset=5)' }] })
    const terminal = render(<SwarmBoardToolRow {...terminalProps} />)
    expect(terminal.container.textContent).toContain('Watched member finished')
    terminal.unmount()

    const hitProps = boardRowProps('swarm_wait', { ...waitBlock, content: [{ type: 'text', text: '[p_1 04:00:00] alpha (finding): found\n(offset=5)' }] })
    const hit = render(<SwarmBoardToolRow {...hitProps} />)
    expect(hit.container.textContent).toContain('Received swarm activity')
  })

  it('renders board tool preparing, running, error, stopped, and empty states', () => {
    const preparing = { phase: 'preparing', toolName: 'swarm_board_read', block: { phase: 'preparing', callId: 'c1', name: 'swarm_board_read', turn: 1, step: 1, time: 1, subCalls: [], args: PartialArguments.fromText('') }, t } as never as BoardProps
    const renderedPreparing = render(<SwarmBoardToolRow {...preparing} />)
    expect(renderedPreparing.container.textContent).toContain('Reading swarm board…')
    renderedPreparing.unmount()

    const argsRaw = JSON.stringify({ any: true })
    const starting = { phase: 'start', toolName: 'swarm_wait', block: { phase: 'start', callId: 'c1', name: 'swarm_wait', turn: 1, step: 1, time: 1, subCalls: [], argsRaw, args: PartialArguments.fromText(argsRaw) }, t } as never as BoardProps
    const renderedStarting = render(<SwarmBoardToolRow {...starting} />)
    expect(renderedStarting.container.textContent).toContain('Waiting for swarm activity…')
    fireEvent.click(renderedStarting.getByText('Wait for swarm'))
    expect(renderedStarting.container.textContent).toContain('any teammate')
    renderedStarting.unmount()

    const failed = { phase: 'result', toolName: 'swarm_board_post', block: { kind: 'tool-result', seq: 1, time: 1, callId: 'c1', callTime: null, subCalls: [], name: 'swarm_board_post', args: PartialArguments.fromText('{}'), call: { name: 'swarm_board_post', argsRaw: '{}' }, content: [], isError: true, error: { name: 'SwarmError', code: 'FAILED' } }, t } as never as BoardProps
    const renderedFailed = render(<SwarmBoardToolRow {...failed} />)
    expect(renderedFailed.container.querySelector('[data-state="error"]')).not.toBeNull()
    expect(renderedFailed.container.textContent).toContain('Failed')
    fireEvent.click(renderedFailed.getByText('Post to swarm board'))
    expect(renderedFailed.container.textContent).toContain('SwarmError: FAILED')
    expect(renderedFailed.container.querySelector('[data-error]')).not.toBeNull()
    renderedFailed.unmount()

    const failedBlock = { ...(failed.block as never as Record<string, unknown>) }
    const emptyOk = boardRowProps('swarm_board_post', { ...failedBlock, isError: false, error: undefined, content: [] })
    const renderedEmpty = render(<SwarmBoardToolRow {...emptyOk} />)
    fireEvent.click(renderedEmpty.getByText('Post to swarm board'))
    expect(renderedEmpty.container.textContent).toContain('No board output')
    renderedEmpty.unmount()

    const stopped = boardRowProps('swarm_board_post', { ...failedBlock, isError: false, error: { name: 'SwarmError', code: 'interrupted' } })
    const renderedStopped = render(<SwarmBoardToolRow {...stopped} />)
    expect(renderedStopped.container.querySelector('[data-state="stopped"]')).not.toBeNull()
    expect(renderedStopped.container.textContent).toContain('Stopped')
    renderedStopped.unmount()

    const stoppedMeta = boardRowProps('swarm_board_post', { ...failedBlock, isError: false, error: undefined, meta: { stopped: true } })
    const renderedMeta = render(<SwarmBoardToolRow {...stoppedMeta} />)
    expect(renderedMeta.container.querySelector('[data-state="error"]')).not.toBeNull()
  })
})
