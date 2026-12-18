import { describe, expect, it } from 'vitest'
import { en, zh } from '../../src/client/locales.ts'
import type { SwarmKey } from '../../src/client/locales.ts'
import { boardActivityStatus, clipText, memberStatusLabel, postKindLabel, shortSwarmId, swarmActivities } from '../../src/client/swarm-activities.ts'
import { firstLine, isStoppedMeta, parseSwarmArgs, parseSwarmMeta, resultText } from '../../src/client/card-model.ts'
import type { SwarmProjectionView } from '../../src/swarm-types.ts'
import { swarmPresentationMeta } from '../../src/tool-schemas.ts'

const t = (key: SwarmKey, params: Record<string, string | number> = {}): string => {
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
  it('keeps English and Chinese dictionaries on the same keys and placeholders', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en) as SwarmKey[]) {
      const placeholders = (text: string): string[] => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1] ?? '').sort()
      expect(placeholders(zh[key]), key).toEqual(placeholders(en[key]))
      expect(zh[key].length, key).toBeGreaterThan(0)
    }
  })

  it('uses every dictionary key in rendered Client copy', async () => {
    const { readFileSync, readdirSync, statSync } = await import('node:fs')
    const { join } = await import('node:path')
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
      const path = join(dir, name)
      return statSync(path).isDirectory() ? walk(path) : [path]
    })
    const sources = walk('src/client')
      .filter(file => /\.(ts|tsx)$/.test(file) && !file.endsWith('locales.ts'))
      .map(file => readFileSync(file, 'utf8'))
      .join('\n')
    const dead = (Object.keys(en) as SwarmKey[]).filter(key => !sources.includes(`'${key}'`) && !sources.includes(`"${key}"`))
    expect(dead).toEqual([])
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
    expect(clipText('abcdef', 4)).toBe('abc…')
    expect(clipText('abc', 4)).toBe('abc')
  })

  it('derives terminal statuses, localizes unknown statuses, and includes projection failure items', () => {
    const active = view().swarms[0]!
    expect(boardActivityStatus({ ...active, members: active.members.map(member => ({ ...member, status: 'completed' as const })) })).toBe('done')
    expect(boardActivityStatus({ ...active, members: [{ ...active.members[0]!, status: 'failed' }, { ...active.members[1]!, status: 'failed' }] })).toBe('failed')
    expect(boardActivityStatus({ ...active, members: [{ ...active.members[0]!, status: 'aborted' }, { ...active.members[1]!, status: 'aborted' }] })).toBe('canceled')
    expect(memberStatusLabel('bogus', t)).toBe('unknown')
    expect(memberStatusLabel('bogus', key => zh[key])).toBe('未知')
    expect(postKindLabel('custom_kind', t)).toBe('custom_kind')
    const failed = swarmActivities({
      mode: true,
      swarms: [{ ...active, synthesis: { status: 'failed', provider: 'mock', model: 'm1' } }],
    }, t)
    expect(failed[0]?.details?.description?.[2]).toBe('Synthesis failed: unknown error')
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

  it('round-trips host presentation metadata into the Client card model', () => {
    const longConclusion = 'x'.repeat(900)
    const longReport = 'y'.repeat(4100)
    const meta = swarmPresentationMeta({
      swarmId: 'sw-9',
      total: 3,
      succeeded: 1,
      failed: 1,
      aborted: 1,
      members: [
        { index: 1, name: 'alpha', role: 'researcher', status: 'completed', provider: 'mock', model: 'm1', conclusion: longConclusion, conclusionTruncated: true },
        { index: 2, name: 'beta', status: 'failed', provider: 'mock', model: 'm1', error: 'boom' },
        { index: 3, name: 'gamma', status: 'aborted', provider: 'mock', model: 'm1', error: 'cancelled' },
      ],
      boardDigest: 'Board digest',
      synthesis: { status: 'completed', report: longReport, truncated: true, role: 'writer', provider: 'mock', model: 'm1' },
    }, 16_000)
    const parsed = parseSwarmMeta(meta)
    expect(parsed).toMatchObject({ swarmId: 'sw-9', total: 3, succeeded: 1, failed: 1, aborted: 1, boardDigest: 'Board digest' })
    expect(parsed?.members[0]).toMatchObject({ name: 'alpha', role: 'researcher', conclusionTruncated: true })
    expect(parsed?.members[1]).toMatchObject({ status: 'failed', error: 'boom' })
    expect(parsed?.members[2]).toMatchObject({ status: 'aborted', error: 'cancelled' })
    expect(parsed?.synthesis).toMatchObject({ status: 'completed', role: 'writer', truncated: true })
    expect(parsed?.synthesis?.report?.length).toBeGreaterThan(0)
    const clippedMeta = swarmPresentationMeta({
      swarmId: 'sw-9', total: 1, succeeded: 1, failed: 0, aborted: 0,
      members: [{ index: 1, name: 'alpha', status: 'completed', provider: 'mock', model: 'm1', conclusion: longConclusion }],
      synthesis: { status: 'completed', report: longReport, provider: 'mock', model: 'm1' },
    }, 1000)
    const clipped = parseSwarmMeta(clippedMeta)
    expect(clipped).toBeDefined()
    const totalChars = (clipped?.members[0]?.conclusion?.length ?? 0) + (clipped?.synthesis?.report?.length ?? 0)
    expect(totalChars).toBeLessThanOrEqual(1000)
    expect(clipped?.synthesis?.report?.length ?? 0).toBeLessThan(longReport.length)
    const failedMeta = swarmPresentationMeta({
      swarmId: 'sw-9', total: 1, succeeded: 0, failed: 1, aborted: 0,
      members: [{ index: 1, name: 'alpha', status: 'failed', provider: 'mock', model: 'm1', error: 'boom' }],
      synthesis: { status: 'failed', error: 'synth error', provider: 'mock', model: 'm1' },
    }, 16_000)
    expect(parseSwarmMeta(failedMeta)?.synthesis).toMatchObject({ status: 'failed', error: 'synth error' })
  })

  it('flattens result blocks and detects stopped metadata', () => {
    const running = {
      phase: 'start' as const,
      callId: 'c1', name: 'spawn_swarm', turn: 1, step: 1, time: 1, subCalls: [],
      args: parseSwarmArgs('{"prompt_template":"x","items":[]}') as never,
      argsRaw: '{"prompt_template":"x","items":[]}',
    }
    const settled = {
      kind: 'tool-result' as const, seq: 1, time: 1, callId: 'c1', callTime: null, subCalls: [],
      name: 'spawn_swarm', args: running.args,
      call: { name: 'spawn_swarm', argsRaw: running.argsRaw },
      content: [{ type: 'text' as const, text: 'line one' }, { type: 'text' as const, text: 'line two\n' }, { type: 'text' as const, text: 'line three' }],
      isError: false,
    }
    expect(resultText(running as never)).toBeNull()
    expect(resultText(settled as never)).toBe('line one\nline two\nline three')
    const errorOnly = { ...settled, content: [], isError: true, error: { name: 'SwarmError', code: 'SWARM_ALL_FAILED' } }
    expect(resultText(errorOnly as never)).toBe('SwarmError: SWARM_ALL_FAILED')
    const empty = { ...settled, content: [] }
    expect(resultText(empty as never)).toBeNull()
    expect(firstLine('a\nb')).toBe('a')
    expect(firstLine('a')).toBe('a')
    expect(isStoppedMeta({ stopped: true })).toBe(true)
    expect(isStoppedMeta({ stopped: false })).toBe(false)
    expect(isStoppedMeta(null)).toBe(false)
    expect(isStoppedMeta([])).toBe(false)
    expect(isStoppedMeta('stopped')).toBe(false)
  })
})
