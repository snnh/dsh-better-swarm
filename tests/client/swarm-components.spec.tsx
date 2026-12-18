// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { PartialArguments } from '@deepseek-ai/dsh-util-values'
import { en } from '../../src/client/locales.ts'
import type { SwarmKey } from '../../src/client/locales.ts'
import { SwarmBoardToolRow } from '../../src/client/SwarmBoardToolRow.tsx'
import { SwarmModeToggle } from '../../src/client/SwarmModeToggle.tsx'
import { SwarmActivityContent } from '../../src/client/SwarmPanel.tsx'
import { SwarmToolCard } from '../../src/client/SwarmToolCard.tsx'
import type { SwarmProjectionView } from '../../src/swarm-types.ts'

afterEach(() => { cleanup() })

const rawT = (key: SwarmKey, params: Record<string, string | number> = {}): string => {
  let text: string = en[key]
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

type ModeProps = Parameters<typeof SwarmModeToggle>[0]
type ActivityProps = Parameters<typeof SwarmActivityContent>[0]
type CardProps = Parameters<typeof SwarmToolCard>[0]
type BoardProps = Parameters<typeof SwarmBoardToolRow>[0]

describe('Swarm Client components', () => {
  it('renders the model-menu switch for a root session and hides it for subagents', () => {
    const baseProps: ModeProps = {
      sessionId: 'root' as never,
      locked: false,
      dismiss: () => undefined,
      reportFailure: () => undefined,
      selectSwarmMode: async () => null,
      useSession: (selector: (value: { subagent: null }) => unknown) => selector({ subagent: null }),
      useSessions: (selector: (value: { byId: Record<string, unknown> }) => unknown) => selector({ byId: {} }),
      useProjection: () => view(false),
      openPane: () => undefined,
      t,
    } as unknown as ModeProps
    const root = render(<SwarmModeToggle {...baseProps} />)
    const button = root.getByRole('switch')
    expect(button.getAttribute('aria-checked')).toBe('false')
    expect(button.textContent).toContain('Off')
    root.unmount()
    const childProps = {
      ...baseProps,
      useSession: (selector: (value: { subagent: { name: string } }) => unknown) => selector({ subagent: { name: 'alpha' } }),
    } as unknown as ModeProps
    const child = render(<SwarmModeToggle {...childProps} />)
    expect(child.container.innerHTML).toBe('')
  })

  it('toggles through the injected select callback and reports failures', async () => {
    const selected: Array<[string, boolean]> = []
    let failNext = false
    const reportFailure = (message: string): void => { selected.push([`failure:${message}`, false]) }
    const props = {
      sessionId: 'root' as never,
      locked: false,
      dismiss: () => undefined,
      reportFailure,
      selectSwarmMode: async (sessionId: string, enabled: boolean) => {
        selected.push([sessionId, enabled])
        if (failNext) { failNext = false; return 'boom' }
        return null
      },
      useSession: (selector: (value: { subagent: null }) => unknown) => selector({ subagent: null }),
      useSessions: (selector: (value: { byId: Record<string, unknown> }) => unknown) => selector({ byId: {} }),
      useProjection: () => view(false),
      openPane: () => undefined,
      t,
    } as unknown as ModeProps
    const rendered = render(<SwarmModeToggle {...props} />)
    await act(async () => { fireEvent.click(rendered.getByRole('switch')) })
    expect(selected).toEqual([['root', true]])
    failNext = true
    await act(async () => { fireEvent.click(rendered.getByRole('switch')) })
    expect(selected).toEqual([['root', true], ['root', true], ['failure:Could not change Swarm mode: boom', false]])
  })

  it('renders expanded Swarm board details with members, posts, private label, synthesis, and digest', () => {
    const props = {
      itemId: 'sw-1a2b3c4d',
      useProjection: () => view(),
      t,
    } as unknown as ActivityProps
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

  it('renders a projection failure row when the swarm view failed', () => {
    const props = {
      itemId: '__swarm_failure__',
      useProjection: () => ({ mode: true, swarms: [], failure: 'bad checkpoint' } as SwarmProjectionView),
      t,
    } as unknown as ActivityProps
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
    const argsRaw = JSON.stringify({ prompt_template: 'Do {{item}}', items: ['TASK-A', 'TASK-B'] })
    const props = {
      phase: 'result',
      toolName: 'spawn_swarm',
      block: {
        kind: 'tool-result', seq: 1, time: 1, callId: 'c1', callTime: null, subCalls: [],
        name: 'spawn_swarm',
        argsRaw,
        args: PartialArguments.fromText(argsRaw),
        call: { name: 'spawn_swarm', argsRaw },
        content: [{ type: 'text', text: 'plain output' }],
        isError: false,
        meta,
      },
      t,
    } as unknown as CardProps
    const rendered = render(<SwarmToolCard {...props} />)
    const rootText = rendered.container.textContent ?? ''
    expect(rootText).toContain('2 members · 1 succeeded · 1 failed')
    fireEvent.click(rendered.getByText('Swarm'))
    const expanded = rendered.container.textContent ?? ''
    expect(expanded).toContain('merged report')
    expect(expanded).toContain('[1/2] alpha')
    expect(expanded).toContain('alpha done')
    expect(expanded).toContain('TASK-A')
    expect(expanded).toContain('Board: sw-1a2b3c4d')
  })

  it('renders error summaries for failed spawn_swarm calls without metadata', () => {
    const argsRaw = JSON.stringify({ prompt_template: 'Do {{item}}', items: ['A', 'B'] })
    const props = {
      phase: 'result',
      toolName: 'spawn_swarm',
      block: {
        kind: 'tool-result', seq: 1, time: 1, callId: 'c1', callTime: null, subCalls: [],
        name: 'spawn_swarm',
        args: PartialArguments.fromText(argsRaw),
        call: { name: 'spawn_swarm', argsRaw },
        content: [{ type: 'text', text: 'all 2 swarm members failed\n[1/2] alpha failed' }],
        isError: true,
        error: { name: 'SwarmError', code: 'SWARM_ALL_FAILED' },
      },
      t,
    } as unknown as CardProps
    const rendered = render(<SwarmToolCard {...props} />)
    expect(rendered.container.textContent).toContain('all 2 swarm members failed')
  })

  it('renders compact board tool rows with arguments and output', () => {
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
    } as unknown as BoardProps
    const post = render(<SwarmBoardToolRow {...postProps} />)
    expect(post.container.textContent).toContain('posted p_1 (offset=1)')
    fireEvent.click(post.getByText('Post to swarm board'))
    expect(post.container.textContent).toContain('finding · found A')
    post.unmount()
    const readArgsJson = JSON.stringify({ since: 2, from: 'alpha' })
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
    } as unknown as BoardProps
    const read = render(<SwarmBoardToolRow {...readProps} />)
    expect(read.container.textContent).toContain('(board is empty)')
    fireEvent.click(read.getByText('Read swarm board'))
    expect(read.container.textContent).toContain('since=2 · from=alpha')
  })
})
