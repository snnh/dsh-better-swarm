import { describe, expect, it } from 'vitest'
import { setupSwarm, textResponse, toolResultText } from './harness.ts'

describe('spawn_swarm routing and validation', () => {
  it('limits explicit routes to the parent route while subagent model selection is disabled', async () => {
    const harness = await setupSwarm({
      handler: (options) => {
        return textResponse(`${options.provider}/${options.model}`)
      },
    })
    const rejected = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      provider: 'mock',
      model: 'alt-model',
    })
    expect(rejected.isError).toBe(true)
    if (!rejected.isError) throw new Error('expected route rejection')
    expect(rejected.error.info?.name).toBe('SwarmError')
    expect(rejected.error.info?.code).toBe('SWARM_ROUTE_NOT_ALLOWED')
    expect(harness.adapter.requests).toHaveLength(0)

    const inherited = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      provider: 'mock',
      model: 'mock-model',
    })
    expect(inherited.isError).toBe(false)
    if (inherited.isError) throw new Error(toolResultText(inherited))
    expect((inherited.value as { members: Array<{ conclusion?: string }> }).members.map(member => member.conclusion)).toEqual([
      'mock/mock-model',
      'mock/mock-model',
    ])
  })

  it('allows explicit routes authorized by the live subagent model selection policy', async () => {
    const harness = await setupSwarm({
      handler: (options) => textResponse(`${options.provider}/${options.model}`),
    })
    harness.ctx.provide('subagentModelSelection', {
      allowedRoutes: () => [{ provider: 'mock', model: 'alt-model' }],
      defaultRoute: () => undefined,
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      provider: 'mock',
      model: 'alt-model',
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { members: Array<{ provider: string; model: string; conclusion?: string }> }
    expect(value.members.map(member => [member.provider, member.model, member.conclusion])).toEqual([
      ['mock', 'alt-model', 'mock/alt-model'],
      ['mock', 'alt-model', 'mock/alt-model'],
    ])
  })

  it('resolves role-config roles, applies defaultRole, and lets an item route replace the call-level route', async () => {
    const harness = await setupSwarm({
      config: { defaultRole: 'fast' },
      handler: (options) => textResponse(`${options.provider}/${options.model}`),
    })
    harness.ctx.provide('modelRoles', {
      resolveRole: async (role: string) => {
        if (role === 'fast') return { role, provider: 'mock', model: 'fast-model' }
        if (role === 'deep') return { role, provider: 'mock', model: 'deep-model' }
        return undefined
      },
    })
    harness.ctx.provide('subagentModelSelection', {
      allowedRoutes: () => [{ provider: 'mock', model: 'alt-model' }],
      defaultRoute: () => undefined,
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', { task: 'TASK-B', role: 'deep' }, { task: 'TASK-C', provider: 'mock', model: 'alt-model' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { members: Array<{ name: string; role?: string; model: string; conclusion?: string }> }
    expect(value.members.map(member => [member.role, member.model, member.conclusion])).toEqual([
      ['fast', 'fast-model', 'mock/fast-model'],
      ['deep', 'deep-model', 'mock/deep-model'],
      [undefined, 'alt-model', 'mock/alt-model'],
    ])
  })

  it('rejects missing, unknown, or conflicting role routes before starting any member', async () => {
    const harness = await setupSwarm({
      handler: () => textResponse('should not run'),
    })
    const missingService = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      role: 'fast',
    })
    expect(missingService.isError).toBe(true)
    if (!missingService.isError) throw new Error('expected role rejection')
    expect(missingService.error.info?.code).toBe('SWARM_ROLE_UNAVAILABLE')
    expect(harness.adapter.requests).toHaveLength(0)

    harness.ctx.provide('modelRoles', { resolveRole: async () => undefined })
    const unknownRole = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      role: 'missing',
    })
    expect(unknownRole.isError).toBe(true)
    if (!unknownRole.isError) throw new Error('expected role rejection')
    expect(unknownRole.error.info?.code).toBe('SWARM_ROLE_UNAVAILABLE')

    const conflict = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      role: 'fast',
      provider: 'mock',
      model: 'mock-model',
    })
    expect(conflict.isError).toBe(true)
    if (!conflict.isError) throw new Error('expected route conflict')
    expect(conflict.error.info?.code).toBe('INVALID_ARGS')
    expect(harness.adapter.requests).toHaveLength(0)
  })

  it('validates item counts, placeholders, distinct prompts, and member names before starting', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('unused') })
    const cases: Array<[object, string]> = [
      [{ prompt_template: 'Run {{item}}', items: ['only'] }, 'between 2 and 16'],
      [{ prompt_template: 'Run it', items: ['A', 'B'] }, '{{item}}'],
      [{ prompt_template: 'Run {{item}}', items: ['same', 'same'] }, 'distinct'],
      [{ prompt_template: 'Run {{item}}', items: ['A', '   '] }, 'non-empty'],
      [{ prompt_template: 'Run {{item}}', items: [{ task: 'A', name: 'Bad Name' }, 'B'] }, 'name must be'],
      [{ prompt_template: 'Run {{item}}', items: [{ task: 'A', name: 'lead' }, 'B'] }, 'name must be'],
      [{ prompt_template: 'Run {{item}}', items: [{ task: 'A', name: 'dup' }, { task: 'B', name: 'dup' }] }, 'duplicate'],
    ]
    for (const [args, expected] of cases) {
      const result = await harness.call('spawn_swarm', args)
      expect(result.isError, JSON.stringify(args)).toBe(true)
      if (!result.isError) throw new Error('expected argument failure')
      expect(result.error.info?.code).toBe('INVALID_ARGS')
      expect(result.error.message).toContain(expected)
    }
    expect(harness.adapter.requests).toHaveLength(0)
  })

  it('rejects a missing subagent provider or preset service before starting members', async () => {
    const missingProvider = await setupSwarm({
      config: { provider: 'missing' },
      handler: () => textResponse('unused'),
    })
    const providerResult = await missingProvider.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
    })
    expect(providerResult.isError).toBe(true)
    if (!providerResult.isError) throw new Error('expected provider failure')
    expect(providerResult.error.info?.code).toBe('TOOL_CONTEXT_UNAVAILABLE')
    expect(missingProvider.adapter.requests).toHaveLength(0)

    const missingPreset = await setupSwarm({
      handler: () => textResponse('unused'),
    })
    const presetResult = await missingPreset.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      agent_preset: 'review',
    })
    expect(presetResult.isError).toBe(true)
    if (!presetResult.isError) throw new Error('expected preset failure')
    expect(presetResult.error.info?.code).toBe('TOOL_CONTEXT_UNAVAILABLE')
    expect(missingPreset.adapter.requests).toHaveLength(0)
  })
})
