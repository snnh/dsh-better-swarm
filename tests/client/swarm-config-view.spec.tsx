// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { en } from '../../src/client/locales.ts'
import type { SwarmKey } from '../../src/client/locales.ts'
import { SwarmConfigPage } from '../../src/client/SwarmConfigPage.tsx'
import type { SwarmConfigPageProps } from '../../src/client/SwarmConfigPage.tsx'
import { SwarmView } from '../../src/client/SwarmView.tsx'
import { SwarmActivityContent } from '../../src/client/SwarmPanel.tsx'
import type { SwarmActivityContentProps } from '../../src/client/SwarmPanel.tsx'
import { SwarmConfigPageController } from '../../src/client/swarm-config.ts'
import type { SwarmConfigFormState } from '../../src/client/swarm-config.ts'
import type { SwarmProjectionView } from '../../src/swarm-types.ts'

afterEach(() => { cleanup() })

const t = ((key: SwarmKey, params: Record<string, string | number> = {}): string => {
  let text: string = en[key]
  for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
  return text
}) as never

function configState(overrides: Partial<SwarmConfigFormState> = {}): SwarmConfigFormState {
  const field = (text: string) => ({ text, overridden: false, invalid: false })
  return {
    available: true,
    writable: true,
    dirty: false,
    invalid: false,
    saving: false,
    failed: false,
    maxConcurrentMembers: field('4'),
    maxMembers: field('16'),
    memberMaxTurns: field(''),
    synthesisEnabled: field('true'),
    systemPromptEnabled: field('true'),
    effective: { maxConcurrentMembers: 4, maxMembers: 16, synthesisEnabled: true, systemPromptEnabled: true },
    ...overrides,
  }
}

function view(): SwarmProjectionView {
  return {
    mode: true,
    swarms: [
      {
        id: 'sw-1a2b3c4d',
        createdAt: 100,
        updatedAt: 200,
        members: [
          { index: 1, name: 'alpha', childId: 'child-1', provider: 'mock', model: 'm1', taskExcerpt: 'inspect parser', status: 'completed', startedAt: 100, endedAt: 150, turns: 3, toolsUsed: 2 },
        ],
        posts: [{ id: 'p_1', seq: 1, ts: '2026-12-18T04:00:00.000Z', from: 'alpha', text: 'found one issue', kind: 'finding', priority: 'normal' }],
        audit: [
          { id: 'a_1', seq: 1, ts: '2026-12-18T04:00:00.000Z', kind: 'roster', event: 'roster' },
          { id: 'a_2', seq: 2, ts: '2026-12-18T04:00:01.000Z', kind: 'lifecycle', event: 'completed', member: 'alpha' },
        ],
        outcome: 'completed',
        endedAt: 200,
        synthesis: { status: 'completed', report: 'summary report', provider: 'mock', model: 'm1', turns: 2, usage: { inputTokens: 12, outputTokens: 8 } },
      },
    ],
  }
}

describe('Swarm configuration page', () => {
  it('renders the summary and the editable form with validation and save', () => {
    const edit = vi.fn()
    const save = vi.fn()
    const discard = vi.fn()
    const state = configState({ dirty: true })
    const props = {
      view: 'summary',
      useSwarmConfig: (selector: (value: SwarmConfigFormState) => unknown) => selector(state),
      edit, save, discard, t,
    } as never as SwarmConfigPageProps
    const summary = render(<SwarmConfigPage {...props} />)
    expect(summary.container.textContent).toContain('Up to 4 members run at once.')

    const page = render(<SwarmConfigPage {...props} view="page" />)
    const inputs = page.container.querySelectorAll('input[type="number"]')
    expect(inputs).toHaveLength(3)
    fireEvent.change(inputs[0]!, { target: { value: '8' } })
    expect(edit).toHaveBeenCalledWith('maxConcurrentMembers', '8')
    const buttons = page.container.querySelectorAll('button')
    fireEvent.click(buttons[0]!)
    expect(edit).toHaveBeenCalledWith('synthesisEnabled', 'false')
    fireEvent.click(buttons[2]!)
    expect(save).toHaveBeenCalled()
  })

  it('shows the unavailable notice and validation error', () => {
    const props = {
      view: 'page',
      useSwarmConfig: (selector: (value: SwarmConfigFormState) => unknown) => selector(configState({ available: false })),
      edit: vi.fn(), save: vi.fn(), discard: vi.fn(), t,
    } as never as SwarmConfigPageProps
    expect(render(<SwarmConfigPage {...props} />).container.textContent).toContain('Swarm settings are unavailable in this deployment.')

    const invalidProps = {
      view: 'page',
      useSwarmConfig: (selector: (value: SwarmConfigFormState) => unknown) => selector(configState({
        maxConcurrentMembers: { text: '0', overridden: true, invalid: true },
      })),
      edit: vi.fn(), save: vi.fn(), discard: vi.fn(), t,
    } as never as SwarmConfigPageProps
    expect(render(<SwarmConfigPage {...invalidProps} />).container.textContent).toContain('Enter whole numbers within the allowed range.')
  })

  it('stages, validates, saves, and discards through SettingsFormModel', async () => {
    const listeners = new Set<() => void>()
    let snapshot = { status: 'ready' as const, value: { maxConcurrentMembers: 4, maxMembers: 16, synthesisEnabled: true, systemPromptEnabled: true }, base: undefined, user: undefined, revision: 3, writable: true }
    const mutate = vi.fn(async () => true)
    const scope = {
      getSnapshot: () => snapshot,
      subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
      mutate,
    }
    const controller = new SwarmConfigPageController(scope as never)
    const face = controller.inject()
    const save = vi.fn()
    const discard = vi.fn()
    const reactProps = {
      view: 'page',
      useSwarmConfig: (selector: (value: SwarmConfigFormState) => unknown) => selector(face.hooks.swarmConfig.getSnapshot()),
      edit: face.edit,
      save: () => { face.save(); save() },
      discard,
      t,
    } as never as SwarmConfigPageProps
    const rendered = render(<SwarmConfigPage {...reactProps} />)
    const inputs = rendered.container.querySelectorAll('input[type="number"]')
    fireEvent.change(inputs[0]!, { target: { value: '7' } })
    fireEvent.change(inputs[2]!, { target: { value: '5' } })
    await controller.inject().save()
    expect(mutate).toHaveBeenCalledWith([
      { op: 'set', path: ['maxConcurrentMembers'], value: 7 },
      { op: 'set', path: ['memberMaxTurns'], value: 5 },
    ], 3)
    controller.dispose()
  })
})

describe('Swarm view and panel progress surfaces', () => {
  it('renders the Swarm main view with members, progress, synthesis usage, copy, and audit', () => {
    const openTranscript = vi.fn()
    const props = {
      useProjection: () => view(),
      openTranscript,
      t,
    } as never as React.ComponentProps<typeof SwarmView>
    const rendered = render(<SwarmView {...props} />)
    const text = rendered.container.textContent ?? ''
    expect(text).toContain('1. alpha')
    expect(text).toContain('3 steps · 2 tools')
    expect(text).toContain('summary report')
    expect(text).toContain('2 calls · 12 input / 8 output tokens')
    expect(text).toContain('found one issue')
    fireEvent.click(rendered.getByText('Open transcript'))
    expect(openTranscript).toHaveBeenCalledWith('child-1')
    fireEvent.click(rendered.getByText('Lifecycle audit · 2'))
    expect(rendered.container.textContent).toContain('completed · alpha')
  })

  it('renders the empty Swarm view and projection failure', () => {
    const empty = render(<SwarmView {...({ useProjection: () => ({ mode: true, swarms: [] }), openTranscript: vi.fn(), t } as never as React.ComponentProps<typeof SwarmView>)} />)
    expect(empty.container.textContent).toContain('No swarm has run in this session yet.')
    const failed = render(<SwarmView {...({ useProjection: () => undefined, openTranscript: vi.fn(), t } as never as React.ComponentProps<typeof SwarmView>)} />)
    expect(failed.container.textContent).toContain('No swarm has run in this session yet.')
  })

  it('renders panel progress, synthesis running, audit, and transcript controls', () => {
    const openTranscript = vi.fn()
    const board = view().swarms[0]!
    const base = { itemId: board.id, openTranscript, t } as never as SwarmActivityContentProps
    const rendered = render(<SwarmActivityContent {...{ ...base, useProjection: () => view() }} />)
    expect(rendered.container.textContent).toContain('3 steps · 2 tools')
    expect(rendered.container.textContent).toContain('2 calls · 12 input / 8 output tokens')
    fireEvent.click(rendered.getByText('Open transcript'))
    expect(openTranscript).toHaveBeenCalledWith('child-1')
    rendered.unmount()

    const running = render(<SwarmActivityContent {...{ ...base, useProjection: () => ({ mode: true, swarms: [{ ...board, synthesis: { status: 'running', provider: 'mock', model: 'm1' } }] }) }} />)
    expect(running.container.textContent).toContain('Synthesis running…')
    running.unmount()

    const emptySynthesis = render(<SwarmActivityContent {...{ ...base, useProjection: () => ({ mode: true, swarms: [{ ...board, synthesis: undefined }] }) }} />)
    expect(emptySynthesis.container.textContent).not.toContain('Synthesis running…')
  })
})
