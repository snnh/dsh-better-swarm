import { describe, expect, it } from 'vitest'
import type { CommandExecution } from '@deepseek-ai/dsh-commands'
import { pluginRecordOf } from '@deepseek-ai/dsh-session-store'
import type {} from '../src/projection-types.ts'
import { parseSwarmMeta } from '../src/client/card-model.ts'
import { memberTaskText, setupSwarm, textResponse, toolCallResponse, toolResultText } from './harness.ts'

function commandText(execution: CommandExecution | undefined): string {
  return execution?.result.text ?? ''
}

describe('Swarm Host projection and session mode', () => {
  it('mirrors roster, statuses, posts, and ending into the swarm projection and compact result metadata', async () => {
    const steps = new Map<string, number>()
    const childToolNames: string[][] = []
    const harness = await setupSwarm({
      handler: (options) => {
        if (options.purpose === 'swarm-synthesis') return textResponse('combined report')
        childToolNames.push((options.tools ?? []).map(tool => tool.name))
        const own = memberTaskText(options)
        const task = own.includes('TASK-POSTER') ? 'poster' : 'other'
        const step = steps.get(task) ?? 0
        steps.set(task, step + 1)
        if (task === 'poster') {
          if (step === 0) return toolCallResponse('post-1', 'swarm_board_post', { text: 'finding from poster', kind: 'finding' })
          return textResponse('poster conclusion')
        }
        if (own.includes('TASK-REVIEWER')) return textResponse('reviewer conclusion')
        return textResponse('unexpected')
      },
    })
    const result = await harness.call('spawn_swarm', {
      prompt_template: 'Handle {{item}}',
      items: [{ task: 'TASK-POSTER', name: 'poster' }, { task: 'TASK-REVIEWER', name: 'reviewer' }],
      synthesize: {},
    })
    expect(result.isError).toBe(false)
    if (result.isError) throw new Error(toolResultText(result))
    for (const names of childToolNames) {
      expect(names).toContain('swarm_board_post')
      expect(names).toContain('swarm_board_read')
      expect(names).toContain('swarm_wait')
      expect(names).not.toContain('spawn_swarm')
    }
    const value = result.value as { swarmId: string }
    const snapshot = harness.ctx.sessionProjections.getProjections(harness.parent.session)
    const view = snapshot.values.swarm
    expect(view).toBeDefined()
    expect(view?.mode).toBe(true)
    expect(view?.swarms).toHaveLength(1)
    const board = view?.swarms[0]
    expect(board?.id).toBe(value.swarmId)
    expect(board?.members.map(member => member.status)).toEqual(['completed', 'completed'])
    expect(board?.posts.map(post => post.text)).toEqual(['finding from poster'])
    expect(board?.outcome).toBe('completed')
    expect(board?.endedAt).toBeTypeOf('number')
    expect(board?.synthesis).toMatchObject({ status: 'completed', report: 'combined report' })
    const recordTypes = harness.parent.session.snapshotEvents().map(event => event.type)
    expect(recordTypes).toEqual(expect.arrayContaining(['plugin:swarm/roster', 'plugin:swarm/status', 'plugin:swarm/post', 'plugin:swarm/end']))
    const meta = parseSwarmMeta(result.meta)
    expect(meta).toMatchObject({ swarmId: value.swarmId, total: 2, succeeded: 2, failed: 0, aborted: 0 })
    expect(meta?.members[0]).toMatchObject({ name: 'poster', status: 'completed', conclusion: 'poster conclusion' })
    expect(meta?.members[1]).toMatchObject({ name: 'reviewer', status: 'completed', conclusion: 'reviewer conclusion' })
    expect(meta?.synthesis).toMatchObject({ status: 'completed', report: 'combined report' })
  })

  it('switches per-session Swarm mode through /swarm and hides spawn_swarm when off', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('unused') })
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeDefined()
    const status = await harness.command(harness.parent, '/swarm status')
    expect(status?.result.kind).toBe('success')
    expect(commandText(status)).toContain('are on')
    const off = await harness.command(harness.parent, '/swarm off')
    expect(off?.result.kind).toBe('success')
    expect(commandText(off)).toContain('disabled')
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeUndefined()
    const view = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    expect(view?.mode).toBe(false)
    const hidden = await harness.call('spawn_swarm', {
      prompt_template: 'Run {{item}}',
      items: ['TASK-A', 'TASK-B'],
    })
    expect(hidden.isError).toBe(true)
    if (!hidden.isError) throw new Error('expected hidden tool')
    expect(hidden.error.info?.code).toBe('UNKNOWN_TOOL')
    const on = await harness.command(harness.parent, '/swarm on')
    expect(on?.result.kind).toBe('success')
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeDefined()
    expect(harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm?.mode).toBe(true)
    const invalid = await harness.command(harness.parent, '/swarm maybe')
    expect(invalid?.result.kind).toBe('error')
    expect(commandText(invalid)).toContain('Usage: /swarm')
    const modeRecord = harness.parent.session.snapshotEvents().filter(event => pluginRecordOf(event)?.type === 'plugin:swarm/mode')
    expect(modeRecord.length).toBe(2)
  })

  it('honors defaultEnabled false for new roots until the session selects on', async () => {
    const harness = await setupSwarm({
      config: { defaultEnabled: false },
      handler: () => textResponse('unused'),
    })
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeUndefined()
    expect(harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm?.mode).toBe(false)
    const on = await harness.command(harness.parent, '/swarm on')
    expect(on?.result.kind).toBe('success')
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeDefined()
  })
})
