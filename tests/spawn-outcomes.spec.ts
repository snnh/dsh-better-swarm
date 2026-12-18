import { describe, expect, it } from 'vitest'
import { errorResponse, memberTaskText, setupSwarm, textResponse, toolCallResponse, toolResultText } from './harness.ts'

describe('spawn_swarm outcomes', () => {
  it('isolates a failed member and keeps successful conclusions', async () => {
    const harness = await setupSwarm({
      handler: (options) => {
        const own = memberTaskText(options)
        if (own.includes('TASK-BAD')) return errorResponse('RATE_LIMIT', 'rate limited')
        return textResponse('good result')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-GOOD', 'TASK-BAD'],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { succeeded: number; failed: number; members: Array<{ status: string; error?: string; stopReason?: string; conclusion?: string }> }
    expect(value.succeeded).toBe(1)
    expect(value.failed).toBe(1)
    expect(value.members[0]).toMatchObject({ status: 'completed', conclusion: 'good result' })
    expect(value.members[1]?.status).toBe('failed')
    expect(value.members[1]?.error).toBeTypeOf('string')
    const text = toolResultText(result)
    expect(text).toContain('1 succeeded, 1 failed')
    expect(text).toContain('[1/2] swarm-')
    expect(text).toContain('FAILED')
  })

  it('fails the tool with SWARM_ALL_FAILED when every member fails', async () => {
    const harness = await setupSwarm({
      handler: () => errorResponse('SERVER', 'broken'),
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
    })
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected failure')
    expect(result.error.info?.name).toBe('SwarmError')
    expect(result.error.info?.code).toBe('SWARM_ALL_FAILED')
    expect(result.error.message).toContain('all 2 swarm members failed')
  })

  it('truncates conclusions at the configured cap and marks truncation', async () => {
    const harness = await setupSwarm({
      config: { maxConclusionChars: 8 },
      handler: () => textResponse('1234567890'),
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { members: Array<{ conclusion?: string; conclusionTruncated?: boolean }> }
    expect(value.members[0]?.conclusion).toBe('1234567…')
    expect(value.members[0]?.conclusionTruncated).toBe(true)
    expect(toolResultText(result)).toContain('[truncated]')
  })

  it('runs one no-tool synthesis round and returns its report before the raw conclusions', async () => {
    const synthesisRequests: Array<{ model: string; hasTools: boolean; text: string; system: string }> = []
    const harness = await setupSwarm({
      handler: (options) => {
        if (options.purpose === 'swarm-synthesis') {
          synthesisRequests.push({
            model: options.model,
            hasTools: (options.tools?.length ?? 0) > 0,
            text: options.messages.map(message => message.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('')).join('\n'),
            system: options.system ?? '',
          })
          return textResponse('## Report\n- merged')
        }
        const own = memberTaskText(options)
        if (own.includes('TASK-A')) return textResponse('finding A')
        return textResponse('finding B')
      },
    })
    harness.ctx.provide('modelRoles', { resolveRole: async (role: string) => role === 'synth' ? { role, provider: 'mock', model: 'synth-model' } : undefined })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: { role: 'synth' },
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    expect(synthesisRequests).toHaveLength(1)
    expect(synthesisRequests[0]?.model).toBe('synth-model')
    expect(synthesisRequests[0]?.hasTools).toBe(false)
    expect(synthesisRequests[0]?.system).toContain('synthesizer of a parallel sub-agent swarm')
    expect(synthesisRequests[0]?.text).toContain('finding A')
    expect(synthesisRequests[0]?.text).toContain('finding B')
    const value = result.value as { synthesis?: { status: string; report?: string; role?: string; provider: string; model: string } }
    expect(value.synthesis).toMatchObject({ status: 'completed', report: '## Report\n- merged', role: 'synth', provider: 'mock', model: 'synth-model' })
    const text = toolResultText(result)
    expect(text).toContain('Synthesis (synth -> mock/synth-model):')
    expect(text.indexOf('## Report')).toBeLessThan(text.indexOf('[1/2]'))
  })

  it('falls back to raw conclusions with an error note when synthesis fails', async () => {
    const harness = await setupSwarm({
      handler: (options) => {
        if (options.purpose === 'swarm-synthesis') return errorResponse('RATE_LIMIT', 'synth overloaded')
        return textResponse('raw conclusion')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: {},
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { synthesis?: { status: string; error?: string } }
    expect(value.synthesis?.status).toBe('failed')
    expect(value.synthesis?.error).toContain('RATE_LIMIT')
    const text = toolResultText(result)
    expect(text).toContain('Synthesis (mock/mock-model) FAILED:')
    expect(text).toContain('raw conclusion')
  })

  it('rejects synthesis when the deployment disables it before starting any member', async () => {
    const harness = await setupSwarm({
      config: { synthesisEnabled: false },
      handler: () => textResponse('should not run'),
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
      synthesize: {},
    })
    expect(result.isError).toBe(true)
    if (!result.isError) throw new Error('expected failure')
    expect(result.error.info?.code).toBe('INVALID_ARGS')
    expect(harness.adapter.requests).toHaveLength(0)
  })

  it('stops a member after max_turns and reports it as failed', async () => {
    let loopRequests = 0
    const harness = await setupSwarm({
      handler: (options) => {
        const own = memberTaskText(options)
        if (own.includes('TASK-LOOP')) {
          loopRequests += 1
          return toolCallResponse(`read-${loopRequests}`, 'swarm_board_read', {})
        }
        return textResponse('fine result')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: [{ task: 'TASK-LOOP', name: 'looper', max_turns: 1 }, { task: 'TASK-FINE', name: 'fine' }],
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    const value = result.value as { succeeded: number; failed: number; members: Array<{ status: string; stopReason?: string; error?: string; conclusion?: string }> }
    expect(value.succeeded).toBe(1)
    expect(value.failed).toBe(1)
    expect(value.members[0]).toMatchObject({ status: 'failed', stopReason: 'max_turns' })
    expect(value.members[0]?.error).toContain('maximum model steps exceeded')
    expect(loopRequests).toBeLessThanOrEqual(2)
    expect(value.members[1]).toMatchObject({ status: 'completed', conclusion: 'fine result' })
  })
})
