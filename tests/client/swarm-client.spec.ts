import { describe, expect, it } from 'vitest'
import type { SwarmProjectionView } from '../../src/swarm-types.ts'
import { en, zh } from '../../src/client/locales.ts'
import { boardActivityStatus, postKindLabel, shortSwarmId, swarmActivities } from '../../src/client/swarm-activities.ts'
import { parseSwarmArgs, parseSwarmMeta } from '../../src/client/card-model.ts'

const t = (key: keyof typeof en, params: Record<string, string | number> = {}): string => {
  let text: string = en[key]
  for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
  return text
}

function view(overrides: Partial<SwarmProjectionView> = {}): SwarmProjectionView {
  return {
    mode: true,
    swarms: [
      {
        id: 'sw-1a2b3c4d',
        createdAt: 100,
        updatedAt: 200,
        members: [
          { index: 1, name: 'alpha', provider: 'mock', model: 'm1', taskExcerpt: 'inspect parser', status: 'completed', startedAt: 100, endedAt: 150 },
          { index: 2, name: 'beta', provider: 'mock', model: 'm2', taskExcerpt: 'review tests', status: 'started', startedAt: 120 },
        ],
        posts: [{ id: 'p_1', seq: 1, ts: '2026-12-18T04:00:00.000Z', from: 'alpha', text: 'found one issue', kind: 'finding', priority: 'normal' }],
        outcome: 'completed',
        endedAt: 200,
        synthesis: { status: 'completed', report: 'summary report', provider: 'mock', model: 'm1' },
      },
    ],
    ...overrides,
  }
}

describe('Swarm Client projection helpers', () => {
  it('keeps English and Chinese dictionaries on the same keys', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
  })

  it('maps active and terminal board states and nested surfaces', () => {
    const items = swarmActivities(view(), t)
    expect(items).toHaveLength(1)
    const item = items[0]
    expect(item).toMatchObject({
      id: 'sw-1a2b3c4d',
      status: 'running',
      action: { kind: 'expand' },
    })
    expect(item?.text).toBe('Swarm 1a2b3c4d · 1/2 done · 1 active')
    expect(item?.time).toBeUndefined()
    expect(item?.details?.description).toEqual(['Task: inspect parser', 'Board posts: 1', 'Synthesis'])
    expect(postKindLabel('decision', t)).toBe('decision')
    expect(shortSwarmId('sw-1a2b3c4d')).toBe('1a2b3c4d')
  })

  it('derives terminal statuses and includes projection failure items', () => {
    const active = view().swarms[0]!
    expect(boardActivityStatus({ ...active, members: active.members.map(member => ({ ...member, status: 'completed' as const })) })).toBe('done')
    expect(boardActivityStatus({ ...active, members: [{ ...active.members[0]!, status: 'failed' }, { ...active.members[1]!, status: 'failed' }] })).toBe('failed')
    expect(boardActivityStatus({ ...active, members: [{ ...active.members[0]!, status: 'aborted' }, { ...active.members[1]!, status: 'aborted' }] })).toBe('canceled')
    const items = swarmActivities({ mode: true, swarms: [], failure: 'bad checkpoint' }, t)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ id: '__swarm_failure__', status: 'attention', text: 'Swarm projection failed: bad checkpoint' })
  })

  it('parses spawn arguments and compact metadata defensively', () => {
    const args = parseSwarmArgs(JSON.stringify({ prompt_template: 'Do {{item}}', items: ['A', { task: 'B', name: 'beta', role: 'fast' }] }))
    expect(args).toEqual({ template: 'Do {{item}}', items: [{ task: 'A' }, { task: 'B', name: 'beta', role: 'fast' }] })
    expect(parseSwarmArgs('{"prompt_template":')).toBeUndefined()
    const meta = parseSwarmMeta({
      version: 1,
      swarmId: 'sw-1',
      total: 1,
      succeeded: 1,
      failed: 0,
      aborted: 0,
      members: [{ index: 1, name: 'alpha', status: 'completed', provider: 'mock', model: 'm1', conclusion: 'done', conclusionTruncated: true }],
      boardDigest: 'Board: sw-1',
      synthesis: { status: 'failed', error: 'boom', provider: 'mock', model: 'm1' },
    })
    expect(meta?.members[0]).toMatchObject({ name: 'alpha', conclusion: 'done', conclusionTruncated: true })
    expect(meta?.synthesis).toMatchObject({ status: 'failed', error: 'boom' })
    expect(parseSwarmMeta({ version: 2 })).toBeUndefined()
    expect(parseSwarmMeta({ version: 1, swarmId: 'sw-1', total: 1, succeeded: 1, failed: 0, aborted: 0, members: [{ index: 1, name: 'x', status: 'bogus', provider: 'p', model: 'm' }] })).toBeUndefined()
  })
})
