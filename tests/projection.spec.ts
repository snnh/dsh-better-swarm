import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { brandString } from '@deepseek-ai/dsh-brand'
import { SessionLogOffset } from '@deepseek-ai/dsh-session'
import type { SessionEvent, SessionId } from '@deepseek-ai/dsh-session'
import SessionStore, { appendPluginRecord } from '@deepseek-ai/dsh-session-store'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { checkpointRowsOf, createLiveSession, MemorySessionDataService, restoreCheckpoint } from '@deepseek-ai/dsh-agent-loop-testkit'
import type { SwarmProjectionState } from '../src/projection.ts'
import { createSwarmProjection } from '../src/projection.ts'
import { setupSwarm, textResponse, toolResultText } from './harness.ts'

const projection = createSwarmProjection(true)
const INITIAL: SwarmProjectionState = projection.init({ version: 4, id: brandString<SessionId>('sw-proj'), createdAt: 0, isSeeded: false } as never, SessionLogOffset(0))

function record(type: string, data: unknown, seq: number, time = seq): SessionEvent {
  return { type, seq, time, data, ignorable: true } as never
}

function rosterEvent(seq: number, time = seq): SessionEvent {
  return record('plugin:swarm/roster', {
    swarmId: 'sw-p',
    createdAt: 100,
    members: [{
      index: 1,
      name: 'worker',
      childId: 'child-1',
      provider: 'mock',
      model: 'mock-model',
      taskExcerpt: 'work',
      status: 'queued',
    }],
  }, seq, time)
}

describe('Swarm projection recovery', () => {
  it('isolates each corrupt record, keeps prior state, and still applies later valid records', () => {
    let state = projection.apply(INITIAL, rosterEvent(1, 10))
    expect(state.failure).toBeUndefined()
    const corrupt = record('plugin:swarm/status', { swarmId: 'sw-p', member: 'worker', status: 'not-a-status', at: 20 }, 2, 20)
    state = projection.apply(state, corrupt)
    expect(state.failure).toBeTypeOf('string')
    expect(state.swarms[0]?.members[0]?.status).toBe('queued')
    const firstFailure = state.failure
    const corruptAgain = record('plugin:swarm/post', { swarmId: 'sw-p', post: { id: 'p_1' } }, 3, 30)
    state = projection.apply(state, corruptAgain)
    expect(state.failure).toBe(firstFailure)
    state = projection.apply(state, record('plugin:swarm/mode', { enabled: false }, 4, 40))
    expect(state.mode).toBe(false)
    state = projection.apply(state, record('plugin:swarm/status', { swarmId: 'sw-p', member: 'worker', status: 'started', at: 50 }, 5, 60))
    expect(state.swarms[0]?.members[0]).toMatchObject({ status: 'started', startedAt: 50 })
    expect(state.swarms[0]?.updatedAt).toBe(60)
    expect(state.failure).toBe(firstFailure)
    const view = projection.wire.view(state)
    expect(view.mode).toBe(false)
    expect(view.failure).toBe(firstFailure)
  })

  it('clears a stale terminal reason when a later status record has none and uses event time for updatedAt', () => {
    let state = projection.apply(INITIAL, rosterEvent(1, 10))
    state = projection.apply(state, record('plugin:swarm/status', { swarmId: 'sw-p', member: 'worker', status: 'aborted', at: 20, reason: 'cancelled' }, 2, 25))
    expect(state.swarms[0]?.members[0]).toMatchObject({ status: 'aborted', endedAt: 20, reason: 'cancelled' })
    expect(state.swarms[0]?.updatedAt).toBe(25)
    state = projection.apply(state, record('plugin:swarm/status', { swarmId: 'sw-p', member: 'worker', status: 'started', at: 30 }, 3, 35))
    const member = state.swarms[0]?.members[0]
    expect(member?.status).toBe('started')
    expect(member?.reason).toBeUndefined()
    expect(state.swarms[0]?.updatedAt).toBe(35)
    state = projection.apply(state, record('plugin:swarm/post', {
      swarmId: 'sw-p',
      post: { id: 'p_1', seq: 1, ts: '2026-01-01T00:00:00.000Z', from: 'worker', text: 'hi', kind: 'finding', priority: 'normal' },
    }, 4, 45))
    expect(state.swarms[0]?.updatedAt).toBe(45)
    state = projection.apply(state, record('plugin:swarm/end', { swarmId: 'sw-p', endedAt: 50, outcome: 'completed' }, 5, 55))
    expect(state.swarms[0]?.updatedAt).toBe(55)
  })

  it('bumps stateVersion to 2 and rebuilds a version-1 checkpoint from the full log', async () => {
    expect(projection.stateVersion).toBe(2)
    const ctx = new Context()
    try {
      await ctx.plugin(SessionStore)
      await ctx.plugin(MemorySessionDataService)
      await ctx.plugin(SessionProjectionRegistry)
      const handle = await ctx.sessionProjections.register(projection)
      const session = await createLiveSession(ctx, { id: brandString<SessionId>('sw-checkpoint') })
      appendPluginRecord(session, 'plugin:swarm/mode', { enabled: false })
      appendPluginRecord(session, 'plugin:swarm/roster', {
        swarmId: 'sw-cp',
        createdAt: 100,
        members: [{
          index: 1,
          name: 'worker',
          childId: brandString<SessionId>('child-cp'),
          provider: 'mock',
          model: 'mock-model',
          taskExcerpt: 'work',
          status: 'queued',
        }],
      })
      appendPluginRecord(session, 'plugin:swarm/status', {
        swarmId: 'sw-cp', member: 'worker', status: 'started', at: 101,
      })
      const live = handle.stateOf(session)
      const checkpoint = checkpointRowsOf(ctx, session).swarm
      if (checkpoint === undefined) throw new Error('swarm checkpoint row is missing')
      expect(checkpoint.ver).toBe(2)
      expect(checkpoint.seq).toBe(session.seq - 1)
      appendPluginRecord(session, 'plugin:swarm/status', {
        swarmId: 'sw-cp', member: 'worker', status: 'completed', at: 102,
      })
      appendPluginRecord(session, 'plugin:swarm/end', {
        swarmId: 'sw-cp', endedAt: 103, outcome: 'completed',
      })
      const full = handle.stateOf(session)
      const events = session.snapshotEvents()
      let replayed = structuredClone(checkpoint.val) as SwarmProjectionState
      for (const event of events.slice(Number(checkpoint.seq) + 1)) replayed = projection.apply(replayed, event)
      expect(replayed).toEqual(full)
      const oldRow = { swarm: { ver: 1, seq: checkpoint.seq, val: live } }
      const restoredOld = restoreCheckpoint(ctx, oldRow, {
        header: session.header, events, inheritedEventCount: session.inheritedEventCount, eventState: 'shared-frozen',
      })
      expect(restoredOld.snapshot.values.swarm).toEqual(projection.wire.view(full))
      expect(restoredOld.checkpoint.swarm?.ver).toBe(2)
      const restoredCurrent = restoreCheckpoint(ctx, checkpointRowsOf(ctx, session), {
        header: session.header, events, inheritedEventCount: session.inheritedEventCount, eventState: 'shared-frozen',
      })
      expect(restoredCurrent.snapshot.values.swarm).toEqual(projection.wire.view(full))
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('recovers a live Session after a corrupt record so /swarm still toggles tools', async () => {
    const harness = await setupSwarm({ handler: () => textResponse('unused') })
    appendPluginRecord(harness.parent.session, 'plugin:swarm/status', JSON.parse('{"swarmId":"broken"}') as never)
    const viewBefore = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    expect(viewBefore?.failure).toBeTypeOf('string')
    expect(viewBefore?.mode).toBe(true)
    const off = await harness.command(harness.parent, '/swarm off')
    expect(off?.result.kind).toBe('success')
    expect(harness.ctx.tools.get('spawn_swarm', harness.parent)).toBeUndefined()
    const viewAfter = harness.ctx.sessionProjections.getProjections(harness.parent.session).values.swarm
    expect(viewAfter?.mode).toBe(false)
    expect(viewAfter?.failure).toBe(viewBefore?.failure)
    const hidden = await harness.call('spawn_swarm', { prompt_template: 'Run {{item}}', items: ['A', 'B'] })
    expect(hidden.isError).toBe(true)
    if (!hidden.isError) throw new Error(toolResultText(hidden))
    expect(hidden.error.info?.code).toBe('UNKNOWN_TOOL')
  })
})
