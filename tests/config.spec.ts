import { describe, expect, it } from 'vitest'
import { Config as ConfigSchema, resolveConfig } from '../src/config.ts'
import { SwarmError } from '../src/error.ts'

describe('swarm configuration', () => {
  it('resolves the documented defaults', () => {
    expect(resolveConfig({})).toEqual({
      enabled: true,
      defaultEnabled: true,
      provider: 'spawn',
      maxMembers: 16,
      maxConcurrentMembers: 4,
      maxPostChars: 500,
      maxConclusionChars: 64_000,
      defaultWaitTimeoutSeconds: 120,
      maxWaitTimeoutSeconds: 300,
      boardRecentPosts: 50,
      boardMaxBytes: 8192,
      boardWaitPosts: 50,
      boardWaitMaxBytes: 8192,
      boardAggregateThreshold: 80,
      boardAggregateBytes: 4096,
      boardPriorityPosts: 20,
      boardDigestPinned: 5,
      boardDigestTail: 3,
      boardDigestBytes: 4096,
      digestEntryChars: 120,
      taskExcerptChars: 80,
      maxOutputChars: 16_000,
      maxSynthesisChars: 32_000,
      synthesisEnabled: true,
    })
  })

  it('rejects out-of-range values, default timeout above the cap, and empty names loudly', () => {
    const cases: Array<[Parameters<typeof resolveConfig>[0], string]> = [
      [{ maxMembers: 1 }, 'maxMembers'],
      [{ maxMembers: 65 }, 'maxMembers'],
      [{ maxConcurrentMembers: 0 }, 'maxConcurrentMembers'],
      [{ maxPostChars: 0 }, 'maxPostChars'],
      [{ maxConclusionChars: 1.5 }, 'maxConclusionChars'],
      [{ memberMaxTurns: 0 }, 'memberMaxTurns'],
      [{ memberMaxTurns: 1001 }, 'memberMaxTurns'],
      [{ defaultWaitTimeoutSeconds: 301, maxWaitTimeoutSeconds: 300 }, 'must not exceed'],
      [{ defaultWaitTimeoutSeconds: 0 }, 'defaultWaitTimeoutSeconds'],
      [{ boardRecentPosts: 0 }, 'boardRecentPosts'],
      [{ boardMaxBytes: 255 }, 'boardMaxBytes'],
      [{ boardAggregateThreshold: 0 }, 'boardAggregateThreshold'],
      [{ boardPriorityPosts: -1 }, 'boardPriorityPosts'],
      [{ digestEntryChars: 19 }, 'digestEntryChars'],
      [{ taskExcerptChars: 2001 }, 'taskExcerptChars'],
      [{ provider: '   ' }, 'provider'],
      [{ defaultRole: '' }, 'defaultRole'],
      [{ agentPreset: ' ' }, 'agentPreset'],
      [{ boardDigestPinned: 101 }, 'boardDigestPinned'],
      [{ boardDigestTail: -1 }, 'boardDigestTail'],
      [{ boardAggregateBytes: 128 }, 'boardAggregateBytes'],
      [{ boardWaitPosts: 0 }, 'boardWaitPosts'],
      [{ boardWaitPosts: 501 }, 'boardWaitPosts'],
      [{ boardWaitMaxBytes: 255 }, 'boardWaitMaxBytes'],
      [{ boardDigestBytes: 255 }, 'boardDigestBytes'],
      [{ maxOutputChars: 255 }, 'maxOutputChars'],
      [{ maxSynthesisChars: 0 }, 'maxSynthesisChars'],
      [{ maxDepth: -1 }, 'maxDepth'],
      [{ maxDepth: 1.5 }, 'maxDepth'],
    ]
    for (const [config, message] of cases) {
      expect(() => resolveConfig(config), JSON.stringify(config)).toThrowError(SwarmError)
      expect(() => resolveConfig(config), JSON.stringify(config)).toThrow(message)
    }
  })

  it('trims named optional values and preserves configured limits', () => {
    expect(resolveConfig({
      enabled: false,
      provider: ' custom-provider ',
      maxMembers: 32,
      maxConcurrentMembers: 8,
      defaultRole: ' fast ',
      agentPreset: ' review ',
      maxDepth: 2,
      synthesisEnabled: false,
    })).toMatchObject({
      enabled: false,
      provider: 'custom-provider',
      maxMembers: 32,
      maxConcurrentMembers: 8,
      defaultRole: 'fast',
      agentPreset: 'review',
      maxDepth: 2,
      synthesisEnabled: false,
    })
    expect(resolveConfig({ maxDepth: 'provider-managed' }).maxDepth).toBe('provider-managed')
  })

  it('exposes a loader schema with defaults and range validation', () => {
    expect(ConfigSchema({})).toMatchObject({
      enabled: true,
      defaultEnabled: true,
      provider: 'spawn',
      maxMembers: 16,
      maxConcurrentMembers: 4,
      defaultWaitTimeoutSeconds: 120,
      maxWaitTimeoutSeconds: 300,
      boardWaitPosts: 50,
      boardWaitMaxBytes: 8192,
      boardDigestBytes: 4096,
      maxOutputChars: 16_000,
      maxSynthesisChars: 32_000,
    })
    expect(() => ConfigSchema({ maxMembers: 1 })).toThrow()
    expect(() => ConfigSchema({ provider: '' })).toThrow()
    expect(() => ConfigSchema({ maxDepth: -1 })).toThrow()
    expect(ConfigSchema({ maxDepth: 'provider-managed' }).maxDepth).toBe('provider-managed')
  })
})
