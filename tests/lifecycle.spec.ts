import { describe, expect, it } from 'vitest'
import { memberTaskText, setupSwarm, textResponse, toolCallResponse, toolResultText } from './harness.ts'

describe('spawn_swarm lifecycle and visibility', () => {
  it('cancels active members and stops queued members when the caller aborts', async () => {
    let childRequests = 0
    const harness = await setupSwarm({
      config: { maxConcurrentMembers: 1 },
      handler: async (options) => {
        const own = memberTaskText(options)
        if (!own.includes('TASK-A')) return textResponse('unexpected')
        childRequests += 1
        await new Promise<void>((resolve) => {
          if (options.signal?.aborted === true) { resolve(); return }
          options.signal?.addEventListener('abort', () => resolve(), { once: true })
        })
        return textResponse('late')
      },
    })
    const controller = new AbortController()
    const pending = harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B', 'TASK-C'],
    }, { signal: controller.signal })
    await new Promise(resolve => setTimeout(resolve, 40))
    controller.abort()
    const result = await pending
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected cancellation failure')
    expect(['ABORTED', 'ABORTED_BEFORE_DISPATCH']).toContain(result.error.info?.code)
    expect(childRequests).toBe(1)
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(harness.ctx.agents.list().map(agent => agent.id)).toEqual(['parent'])
  })

  it('hides member-only board tools from the orchestrator and rejects their direct calls', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('ok') })
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeDefined()
    expect(harness.ctx.tools.get('swarm_board_post', harness.parent)).toBeUndefined()
    expect(harness.ctx.tools.get('swarm_board_read', harness.parent)).toBeUndefined()
    expect(harness.ctx.tools.get('swarm_wait', harness.parent)).toBeUndefined()
    const direct = await harness.call('swarm_board_post', { text: 'hello' })
    expect(direct.isError).toBe(true)
    if (!direct.isError) throw new Error('expected unknown tool')
    expect(direct.error.info?.code).toBe('UNKNOWN_TOOL')
  })

  it('registers no tools when the plugin is disabled', async () => {
    const harness = await setupSwarm({ config: { enabled: false }, handler: () => textResponse('unused') })
    expect(harness.ctx.tools.getAll(harness.parent).map(tool => tool.name)).not.toContain('spawn_swarm')
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeUndefined()
  })

  it('exposes the spawn summary schema and supports member board reads', async () => {
    const steps = new Map<string, number>()
    let readResultText = ''
    const harness = await setupSwarm({
      handler: (options) => {
        const own = memberTaskText(options)
        const task = own.includes('TASK-A') ? 'A' : own.includes('TASK-B') ? 'B' : 'other'
        const step = steps.get(task) ?? 0
        steps.set(task, step + 1)
        if (task === 'A') {
          if (step === 0) return toolCallResponse('read-1', 'swarm_board_read', {})
          if (step === 1) { readResultText = own; return toolCallResponse('post-1', 'swarm_board_post', { text: 'hello from A', kind: 'finding' }) }
          return textResponse('A done')
        }
        if (task === 'B') return textResponse('B done')
        return textResponse('unexpected')
      },
    })
    const schema = harness.ctx.tools.get('spawn_swarm', harness.parent)
    expect(schema?.description).toContain('2 to 16')
    expect(schema?.description).toContain('up to 4')
    expect(schema?.description).toContain('swarm_board_post')
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { succeeded: number; boardDigest?: string }
    expect(value.succeeded).toBe(2)
    expect(value.boardDigest).toContain('hello from A')
    expect(readResultText).toContain('Members: swarm-')
    expect(readResultText).toContain('[started]')
    expect(readResultText).toContain('(offset=0, total=0)')
  })

  it('cancels active work and removes tools when the plugin unloads', async () => {
    let childRequests = 0
    const harness = await setupSwarm({
      handler: async (options) => {
        childRequests += 1
        await new Promise<void>((resolve) => {
          if (options.signal?.aborted === true) { resolve(); return }
          options.signal?.addEventListener('abort', () => resolve(), { once: true })
        })
        return textResponse('late')
      },
    })
    const pending = harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
    })
    await new Promise(resolve => setTimeout(resolve, 30))
    const disposing = harness.pluginFiber.dispose()
    const result = await pending
    await disposing
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected unload cancellation')
    expect(['ABORTED', 'ABORTED_BEFORE_DISPATCH']).toContain(result.error.info?.code)
    expect(childRequests).toBeGreaterThanOrEqual(1)
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(harness.ctx.agents.list().map(agent => agent.id)).toEqual(['parent'])
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeUndefined()
  })
})
