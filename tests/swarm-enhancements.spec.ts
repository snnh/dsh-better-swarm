import { describe, expect, it } from 'vitest'
import { renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import { pluginRecordOf } from '@deepseek-ai/dsh-session-store'
import { memberTaskText, setupSwarm, textResponse, toolCallResponse, toolResultText } from './harness.ts'

function maxTokensResponse(text: string) {
  return [
    { type: 'block-start', index: 0, blockType: 'text' } as const,
    { type: 'text-delta', index: 0, text } as const,
    { type: 'block-end', index: 0, block: { type: 'text', text } } as const,
    { type: 'usage', usage: { inputTokens: 11, outputTokens: 7 } } as const,
    { type: 'finish', reason: { kind: 'max-tokens' } } as const,
  ]
}

describe('swarm enhancements', () => {
  it('adds the Swarm system prompt only for a root agent with Swarm mode on and honors the toggle', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('unused') })
    const enabled = renderPrompt(await harness.ctx.systemPrompt.assemble({ agent: harness.parent }))
    expect(enabled).toContain('Swarm mode is enabled for this session.')
    expect(enabled).toContain('spawn_swarm')
    const test = await setupSwarm({ config: { systemPromptEnabled: false }, handler: () => textResponse('unused') })
    expect(renderPrompt(await test.ctx.systemPrompt.assemble({ agent: test.parent }))).not.toContain('Swarm mode is enabled for this session.')
    const off = await setupSwarm({ config: { defaultEnabled: false }, handler: () => textResponse('unused') })
    expect(renderPrompt(await off.ctx.systemPrompt.assemble({ agent: off.parent }))).not.toContain('Swarm mode is enabled for this session.')
  })

  it('continues a truncated synthesis reply up to synthesize.max_turns and records usage', async () => {
    let synthCalls = 0
    const harness = await setupSwarm({
      handler: (options) => {
        if (options.purpose === 'swarm-synthesis') {
          synthCalls += 1
          return synthCalls === 1 ? maxTokensResponse('part one ') : textResponse('part two')
        }
        return textResponse('member conclusion')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: { max_turns: 2 },
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { synthesis?: { status: string; report?: string; turns?: number; usage?: { inputTokens: number; outputTokens: number } } }
    expect(value.synthesis?.status).toBe('completed')
    expect(value.synthesis?.report).toBe('part one part two')
    expect(value.synthesis?.turns).toBe(2)
    expect(value.synthesis?.usage).toEqual({ inputTokens: 21, outputTokens: 15 })
    expect(synthCalls).toBe(2)
    expect(toolResultText(result)).toContain('part one part two')
  })

  it('stops synthesis continuation at max_turns and marks it truncated', async () => {
    let synthCalls = 0
    const harness = await setupSwarm({
      handler: (options) => {
        if (options.purpose === 'swarm-synthesis') {
          synthCalls += 1
          return maxTokensResponse('piece')
        }
        return textResponse('member conclusion')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: { max_turns: 2 },
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { synthesis?: { status: string; report?: string; truncated?: boolean; turns?: number } }
    expect(synthCalls).toBe(2)
    expect(value.synthesis?.report).toBe('piecepiece')
    expect(value.synthesis?.turns).toBe(2)
    expect(value.synthesis?.truncated).toBe(true)
    expect(toolResultText(result)).toContain('[truncated at output limit]')
  })

  it('rejects an out-of-range synthesize.max_turns before starting members', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('unused') })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: { max_turns: 0 },
    })
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected failure')
    expect(result.error.info?.code).toBe('INVALID_ARGS')
    expect(result.error.message).toContain('synthesize: max_turns')
  })

  it('projects member steps and tool calls plus synthesis running and usage', async () => {
    const steps = new Map<string, number>()
    let harness: Awaited<ReturnType<typeof setupSwarm>>
    harness = await setupSwarm({
      handler: (options) => {
        if (options.purpose === 'swarm-synthesis') return textResponse('report')
        const own = memberTaskText(options)
        if (own.includes('TASK-A')) {
          const step = steps.get('A') ?? 0
          steps.set('A', step + 1)
          if (step === 0) return toolCallResponse('read-1', 'swarm_board_read', {})
          return textResponse('A done')
        }
        return textResponse('B done')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: [{ task: 'TASK-A', name: 'alpha' }, { task: 'TASK-B', name: 'beta' }],
      synthesize: {},
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { members: Array<{ name: string; turns?: number; toolsUsed?: number }> }
    expect(value.members.find(member => member.name === 'alpha')).toMatchObject({ turns: 2, toolsUsed: 1 })
    expect(value.members.find(member => member.name === 'beta')).toMatchObject({ turns: 1, toolsUsed: 0 })
    const view = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    const board = view?.swarms[0]
    expect(board?.members.find(member => member.name === 'alpha')).toMatchObject({ turns: 2, toolsUsed: 1 })
    expect(board?.synthesis).toMatchObject({ status: 'completed', report: 'report', turns: 1 })
    const records = harness.parent.session.snapshotEvents().map(event => pluginRecordOf(event)).filter(record => record !== undefined)
    expect(records.some(record => record.type === 'plugin:swarm/progress')).toBe(true)
    expect(records.some(record => record.type === 'plugin:swarm/synthesis' && (record.data as { status?: string }).status === 'running')).toBe(true)
  })

  it('records a roster and lifecycle audit trail on the board and projection', async () => {
    const harness = await setupSwarm({
      handler: (options) => {
        const own = memberTaskText(options)
        if (own.includes('TASK-BAD')) throw new Error('boom')
        return textResponse('fine')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: [{ task: 'TASK-OK', name: 'good' }, { task: 'TASK-BAD', name: 'bad' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const view = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    const board = view?.swarms[0]
    expect(board?.audit?.[0]).toMatchObject({ kind: 'roster', event: 'roster' })
    expect(board?.audit?.some(entry => entry.event === 'started' && entry.member === 'good')).toBe(true)
    expect(board?.audit?.some(entry => entry.event === 'completed' && entry.member === 'good')).toBe(true)
    expect(board?.audit?.some(entry => entry.event === 'failed' && entry.member === 'bad')).toBe(true)
    const durable = harness.ctx.storageDomain.get('swarm_board')
    expect(durable).toBeDefined()
  })

  it('keeps a reply to a private post private to the same pair', async () => {
    const steps = new Map<string, number>()
    const harness = await setupSwarm({
      config: { maxConcurrentMembers: 1 },
      handler: (options) => {
        const own = memberTaskText(options)
        const task = own.includes('TASK-A') ? 'A' : own.includes('TASK-B') ? 'B' : 'C'
        const step = steps.get(task) ?? 0
        steps.set(task, step + 1)
        if (task === 'A') {
          if (step === 0) return toolCallResponse('p1', 'swarm_board_post', { text: 'secret to b', to: 'b' })
          return textResponse('A done')
        }
        if (task === 'B') {
          if (step === 0) return toolCallResponse('r1', 'swarm_board_post', { text: 'b reply', replyTo: 'p_1' })
          return textResponse('B done')
        }
        if (step === 0) return toolCallResponse('d1', 'swarm_board_post', { text: 'direct hi', to: 'b', direct: true })
        return textResponse('C done')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: [{ task: 'TASK-A', name: 'a' }, { task: 'TASK-B', name: 'b' }, { task: 'TASK-C', name: 'c' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const view = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    const board = view?.swarms[0]
    expect(board?.posts.find(post => post.replyTo === 'p_1')).toMatchObject({ from: 'b', to: 'a' })
    expect(board?.posts.find(post => post.text === 'direct hi')).toMatchObject({ from: 'c', to: 'b' })
  })

  it('delivers a direct board post to a running member inbox', async () => {
    const steps = new Map<string, number>()
    let alphaSawDelivery = false
    const started = Promise.withResolvers<void>()
    const release = Promise.withResolvers<void>()
    const harness = await setupSwarm({
      handler: async (options) => {
        const own = memberTaskText(options)
        const task = own.includes('TASK-A') ? 'A' : 'B'
        const step = steps.get(task) ?? 0
        steps.set(task, step + 1)
        if (task === 'A') {
          if (step === 0) {
            await started.promise
            return toolCallResponse('d1', 'swarm_board_post', { text: 'direct hi', to: 'beta', direct: true })
          }
          alphaSawDelivery = JSON.stringify(options.messages).includes('delivered directly')
          release.resolve()
          return textResponse('A done')
        }
        if (step === 0) {
          started.resolve()
          await release.promise
          return textResponse('B done')
        }
        return textResponse('B done')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: [{ task: 'TASK-A', name: 'alpha' }, { task: 'TASK-B', name: 'beta' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    expect(alphaSawDelivery).toBe(true)
  })

  it('applies live volatile configuration updates to concurrency, tool descriptions, and system prompt', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('unused') })
    const pluginConfig = harness.pluginFiber.effectiveConfig as Record<string, { get: () => unknown; [key: symbol]: (value: unknown) => void }>
    const write = (field: string, value: unknown): void => {
      const ref = pluginConfig[field]
      if (ref === undefined) throw new Error(`missing volatile ref ${field}`)
      const writeVolatile: unknown = Reflect.get(ref, Symbol.for('cosmokit.volatile.write'))
      if (typeof writeVolatile !== 'function') throw new Error(`missing volatile writer ${field}`)
      Reflect.apply(writeVolatile, ref, [value])
    }
    write('maxConcurrentMembers', 9)
    write('maxMembers', 20)
    write('memberMaxTurns', 3)
    write('synthesisEnabled', false)
    write('systemPromptEnabled', false)
    harness.ctx.emit('loader/volatile-update', [['maxConcurrentMembers'], ['maxMembers'], ['memberMaxTurns'], ['synthesisEnabled'], ['systemPromptEnabled']])
    await new Promise(resolve => setTimeout(resolve, 5))
    const schema = harness.ctx.tools.get('spawn_swarm', harness.parent)
    expect(schema?.description).toContain('2 to 20')
    expect(schema?.description).toContain('up to 9')
    const parameters = schema?.parameters as { properties?: { items?: { description?: string } } }
    expect(parameters.properties?.items?.description).toContain('2 to 20')
    expect(renderPrompt(await harness.ctx.systemPrompt.assemble({ agent: harness.parent }))).not.toContain('Swarm mode is enabled for this session.')
    const rejected = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: {},
    })
    expect(rejected.isError).toBe(true)
    if (!rejected.isError) throw new Error('expected synthesis rejection')
    expect(rejected.error.message).toContain('synthesis is disabled')
  })
})
