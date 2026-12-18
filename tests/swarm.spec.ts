import { describe, expect, it } from 'vitest'
import { memberTaskText, requestText, setupSwarm, textResponse, toolCallResponse, toolResultText } from './harness.ts'

describe('spawn_swarm integration', () => {
  it('runs named members with a roster prompt and returns ordered conclusions', async () => {
    const seen: string[] = []
    const tools: string[][] = []
    const harness = await setupSwarm({
      handler: (options) => {
        const text = requestText(options)
        const task = memberTaskText(options)
        seen.push(text)
        tools.push((options.tools ?? []).map(tool => tool.name))
        if (task.includes('TASK-A')) return textResponse('result A')
        if (task.includes('TASK-B')) return textResponse('result B')
        return textResponse('unexpected')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Handle {{item}} now',
      items: [{ task: 'TASK-A', name: 'alpha' }, { task: 'TASK-B', name: 'beta' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as {
      swarmId: string; total: number; succeeded: number; failed: number; aborted: number
      members: Array<{ index: number; name: string; status: string; conclusion?: string; provider: string; model: string; childId?: string }>
    }
    expect(value.total).toBe(2)
    expect(value.succeeded).toBe(2)
    expect(value.failed).toBe(0)
    expect(value.members.map(member => [member.index, member.name, member.status, member.conclusion])).toEqual([
      [1, 'alpha', 'completed', 'result A'],
      [2, 'beta', 'completed', 'result B'],
    ])
    expect(value.members.every(member => member.provider === 'mock' && member.model === 'mock-model')).toBe(true)
    expect(value.members.every(member => typeof member.childId === 'string')).toBe(true)
    expect(toolResultText(result)).toContain('[1/2] alpha (mock/mock-model): result A')
    expect(toolResultText(result)).toContain('[2/2] beta (mock/mock-model): result B')
    expect(seen).toHaveLength(2)
    for (const text of seen) {
      expect(text).toContain('Shared discussion board workflow:')
      expect(text).toContain('alpha')
      expect(text).toContain('beta')
      expect(text).toContain('swarm_board_post')
    }
    for (const names of tools) {
      expect(names).toContain('swarm_board_post')
      expect(names).toContain('swarm_board_read')
      expect(names).toContain('swarm_wait')
    }
  })

  it('coordinates members through post, wait, read, and a broadcast digest', async () => {
    const steps = new Map<string, number>()
    const harness = await setupSwarm({
      handler: (options) => {
        const text = requestText(options)
        const own = memberTaskText(options)
        const task = own.includes('TASK-POSTER') ? 'poster' : own.includes('TASK-WAITER') ? 'waiter' : 'other'
        const step = steps.get(task) ?? 0
        steps.set(task, step + 1)
        if (task === 'poster') {
          if (step === 0) return toolCallResponse('post-1', 'swarm_board_post', { text: 'found A', kind: 'finding' })
          return textResponse('poster done')
        }
        if (task === 'waiter') {
          if (text.includes('found A')) return textResponse('waiter saw A')
          return toolCallResponse('wait-1', 'swarm_wait', { any: true, since: 0, timeoutSeconds: 5 })
        }
        return textResponse('unexpected')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Work on {{item}}',
      items: [{ task: 'TASK-POSTER', name: 'poster' }, { task: 'TASK-WAITER', name: 'waiter' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const text = toolResultText(result)
    expect(text).toContain('[1/2] poster (mock/mock-model): poster done')
    expect(text).toContain('[2/2] waiter (mock/mock-model): waiter saw A')
    expect(text).toContain('Board digest')
    expect(text).toContain('[poster] found A')
    const value = result.value as { boardDigest?: string }
    expect(value.boardDigest).toContain('finding=1')
  })

  it('queues beyond the member concurrency and retries when the global subagent capacity is full', async () => {
    let active = 0
    let peak = 0
    const completionOrder: string[] = []
    const harness = await setupSwarm({
      maxActiveSubagents: 1,
      config: { maxConcurrentMembers: 2 },
      handler: async (options) => {
        const own = memberTaskText(options)
        const match = /TASK-([A-Z]+)/.exec(own)
        const label = match?.[1] ?? '?'
        active += 1
        peak = Math.max(peak, active)
        await new Promise(resolve => setTimeout(resolve, 25))
        active -= 1
        completionOrder.push(label)
        return textResponse(`done ${label}`)
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B', 'TASK-C'],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { succeeded: number; members: Array<{ index: number; conclusion?: string }> }
    expect(value.succeeded).toBe(3)
    expect(value.members.map(member => member.conclusion)).toEqual(['done A', 'done B', 'done C'])
    expect(peak).toBe(1)
    expect(completionOrder).toEqual(['A', 'B', 'C'])
  })

  it('enforces maxConcurrentMembers independently of the larger global subagent capacity', async () => {
    let active = 0
    let peak = 0
    const harness = await setupSwarm({
      maxActiveSubagents: 8,
      config: { maxConcurrentMembers: 2 },
      handler: async (options) => {
        const match = /TASK-([A-Z]+)/.exec(memberTaskText(options))
        const label = match?.[1] ?? '?'
        active += 1
        peak = Math.max(peak, active)
        await new Promise(resolve => setTimeout(resolve, 20))
        active -= 1
        return textResponse(`done ${label}`)
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B', 'TASK-C', 'TASK-D'],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { succeeded: number; members: Array<{ conclusion?: string }> }
    expect(value.succeeded).toBe(4)
    expect(value.members.map(member => member.conclusion)).toEqual(['done A', 'done B', 'done C', 'done D'])
    expect(peak).toBe(2)
  })
})
