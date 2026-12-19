import { describe, expect, it, vi } from 'vitest'
import { pluginRecordOf } from '@deepseek-ai/dsh-session-store'
import { isSessionRoot } from '../src/membership.ts'
import { memberTaskText, requestText, setupSwarm, textResponse, toolCallResponse, toolResultText } from './harness.ts'

describe('spawn_swarm lifecycle and visibility', () => {
  it('cancels active members and stops queued members when the caller aborts', async () => {
    let childRequests = 0
    const started = Promise.withResolvers<void>()
    const harness = await setupSwarm({
      config: { maxConcurrentMembers: 1 },
      handler: async (options) => {
        const own = memberTaskText(options)
        if (!own.includes('TASK-A')) return textResponse('unexpected')
        childRequests += 1
        started.resolve()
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
    await started.promise
    controller.abort()
    const result = await pending
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected cancellation failure')
    expect(['ABORTED', 'ABORTED_BEFORE_DISPATCH']).toContain(result.error.info?.code)
    expect(childRequests).toBe(1)
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(harness.ctx.agents.list().map(agent => agent.id)).toEqual(['parent'])
    const view = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    const board = view?.swarms[0]
    expect(board?.members.map(member => member.status)).toEqual(['aborted', 'aborted', 'aborted'])
    expect(board?.members[0]?.startedAt).toBeTypeOf('number')
    expect(board?.members[1]?.startedAt).toBeUndefined()
    expect(board?.members[2]?.startedAt).toBeUndefined()
    expect(board?.members[1]?.reason).toContain('cancelled before start')
  })

  it('records queued members cancelled during capacity wait as aborted without ever starting', async () => {
    const harness = await setupSwarm({
      maxActiveSubagents: 1,
      config: { maxConcurrentMembers: 2 },
      handler: async (options) => {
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
      items: [{ task: 'TASK-A', name: 'alpha' }, { task: 'TASK-B', name: 'beta' }, { task: 'TASK-C', name: 'gamma' }],
    }, { signal: controller.signal })
    await vi.waitFor(() => {
      const board = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm?.swarms[0]
      expect(board?.members[0]?.status).toBe('started')
    })
    controller.abort()
    const result = await pending
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected cancellation failure')
    const board = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm?.swarms[0]
    expect(board?.members.map(member => [member.name, member.status, member.startedAt])).toEqual([
      ['alpha', 'aborted', expect.any(Number)],
      ['beta', 'aborted', undefined],
      ['gamma', 'aborted', undefined],
    ])
    const statusFor = (name: string) => board?.members.find(member => member.name === name)?.status
    expect(statusFor('beta')).toBe('aborted')
    expect(board?.members.find(member => member.name === 'gamma')?.reason).toContain('cancelled before start')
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
    expect(harness.ctx.tools.get('swarm_board_post', harness.parent)).toBeUndefined()
    const endEvents = harness.parent.session.snapshotEvents().filter(event => pluginRecordOf(event)?.type === 'plugin:swarm/end')
    expect(pluginRecordOf(endEvents.at(-1!)!)?.data).toMatchObject({ outcome: 'aborted' })
    expect(harness.ctx.storageDomain.get('swarm_board')).toBeUndefined()
  })

  it('withholds spawn_swarm from a real ordinary non-member subagent and its direct call is unknown', async () => {
    const release = Promise.withResolvers<void>()
    const harness = await setupSwarm({
      handler: async () => {
        await release.promise
        return textResponse('child done')
      },
    })
    const activation = await harness.ctx.subagents.startActivation({
      provider: 'spawn',
      label: 'ordinary child',
      prompt: [{ type: 'text', text: 'ordinary task' }],
      parent: harness.parent,
      signal: new AbortController().signal,
      delivery: 'caller',
    })
    try {
      const child = await vi.waitFor(() => {
        const agent = harness.ctx.agents.get(activation.childId)
        expect(agent).toBeDefined()
        return agent!
      })
      expect(isSessionRoot(harness.ctx, harness.parent)).toBe(true)
      expect(isSessionRoot(harness.ctx, child)).toBe(false)
      expect(harness.ctx.tools.get('spawn_swarm', child)).toBeUndefined()
      expect(harness.ctx.tools.get('swarm_board_post', child)).toBeUndefined()
      expect(harness.ctx.tools.get('swarm_board_read', child)).toBeUndefined()
      expect(harness.ctx.tools.get('swarm_wait', child)).toBeUndefined()
      const direct = await harness.call('spawn_swarm', {
        prompt_template: 'Run {{item}}',
        items: ['TASK-A', 'TASK-B'],
      }, { agent: child })
      expect(direct.isError).toBe(true)
      if (!direct.isError) throw new Error('expected unknown tool')
      expect(direct.error.info?.code).toBe('UNKNOWN_TOOL')
    } finally {
      release.resolve()
      await activation.result
      await activation.dispose()
    }
  })

  it('treats UNAUTHORIZED and unexpected root lookups as non-root', () => {
    const throwing = { subagents: { rootOf: () => { throw new Error('boom') } } }
    const fakeAgent = { id: 'fake' } as never
    expect(isSessionRoot(throwing as never, fakeAgent)).toBe(false)
    expect(isSessionRoot({ subagents: { rootOf: () => fakeAgent } } as never, fakeAgent)).toBe(true)
  })

  it('checks replyTo visibility without leaking hidden post ids', async () => {
    const steps = new Map<string, number>()
    const requestsByMember = new Map<string, string[]>()
    const harness = await setupSwarm({
      config: { maxConcurrentMembers: 1 },
      handler: (options) => {
        const own = memberTaskText(options)
        const member = own.includes('TASK-A') ? 'a' : own.includes('TASK-B') ? 'b' : own.includes('TASK-C') ? 'c' : 'other'
        const step = steps.get(member) ?? 0
        steps.set(member, step + 1)
        const seen = requestsByMember.get(member) ?? []
        seen.push(requestText(options))
        requestsByMember.set(member, seen)
        if (member === 'a') {
          if (step === 0) return toolCallResponse('post-private', 'swarm_board_post', { text: 'secret to b', to: 'b', kind: 'finding' })
          if (step === 1) return toolCallResponse('post-public', 'swarm_board_post', { text: 'public note', kind: 'finding' })
          return textResponse('a done')
        }
        if (member === 'b') {
          if (step === 0) return toolCallResponse('reply-private', 'swarm_board_post', { text: 'b saw it', replyTo: 'p_1', kind: 'finding' })
          return textResponse('b done')
        }
        if (member === 'c') {
          if (step === 0) return toolCallResponse('reply-hidden', 'swarm_board_post', { text: 'hidden attempt', replyTo: 'p_1', kind: 'finding' })
          if (step === 1) return toolCallResponse('reply-public', 'swarm_board_post', { text: 'c public reply', replyTo: 'p_2', kind: 'finding' })
          if (step === 2) return toolCallResponse('reply-missing', 'swarm_board_post', { text: 'missing attempt', replyTo: 'p_99', kind: 'finding' })
          return textResponse('c done')
        }
        return textResponse('unexpected')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: [{ task: 'TASK-A', name: 'a' }, { task: 'TASK-B', name: 'b' }, { task: 'TASK-C', name: 'c' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const cRequests = requestsByMember.get('c') ?? []
    expect(cRequests.length).toBeGreaterThanOrEqual(4)
    const hiddenFailure = cRequests[1] ?? ''
    const missingFailure = cRequests[3] ?? ''
    expect(hiddenFailure).toContain('replyTo: no post with id "p_1" exists on this board')
    expect(missingFailure).toContain('replyTo: no post with id "p_99" exists on this board')
    const bRequests = requestsByMember.get('b') ?? []
    expect(bRequests[1] ?? '').not.toContain('no post with id')
    const board = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm?.swarms[0]
    expect(board?.posts.map(post => [post.from, post.replyTo, post.text])).toEqual([
      ['a', undefined, 'secret to b'],
      ['a', undefined, 'public note'],
      ['b', 'p_1', 'b saw it'],
      ['c', 'p_2', 'c public reply'],
    ])
  })
})
