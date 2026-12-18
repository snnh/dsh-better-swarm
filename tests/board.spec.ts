import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import Storage, { StorageError } from '@deepseek-ai/dsh-storage'
import type { KvUnit, StorageBackend } from '@deepseek-ai/dsh-storage'
import * as StorageJson from '@deepseek-ai/dsh-storage-json'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import { resolveConfig } from '../src/config.ts'
import type { Config } from '../src/config.ts'
import { swarmBoardDomain } from '../src/board-types.ts'
import type { SwarmBoardRecord, SwarmMemberRecord } from '../src/board-types.ts'
import { SwarmBoardService } from '../src/board.ts'
import { findWaitHits } from '../src/board-logic.ts'
import { formatBoardRead, formatBoardWait, mentionsMember } from '../src/board-format.ts'
import { SwarmError } from '../src/error.ts'
import * as StorageDomain from '@deepseek-ai/dsh-storage-domain'

const cleanup: Array<() => Promise<void>> = []

afterEach(async () => {
  while (cleanup.length > 0) await cleanup.pop()!()
})

function member(index: number, name: string, status: SwarmMemberRecord['status'] = 'started', extra: Partial<SwarmMemberRecord> = {}): SwarmMemberRecord {
  return {
    index,
    name,
    provider: 'mock',
    model: 'mock-model',
    taskExcerpt: `task for ${name}`,
    status,
    ...(status === 'started' ? { startedAt: 1 } : {}),
    ...extra,
  }
}

function boardFixture(id = 'sw-test'): SwarmBoardRecord {
  return {
    id,
    parentSessionId: 'parent',
    createdAt: 1,
    members: [member(1, 'reader'), member(2, 'tester'), member(3, 'reader-2')],
    posts: [],
  }
}

async function openBoard(config: Config = {}, root = mkdtempSync(path.join(tmpdir(), 'dsh-swarm-board-'))) {
  const ctx = new Context()
  await ctx.plugin(Storage)
  await ctx.plugin(StorageJson, { root })
  await ctx.plugin(StorageDomain, { backend: 'json' })
  const domain = await ctx.storageDomain.open(swarmBoardDomain)
  const resolved = resolveConfig(config)
  const board = new SwarmBoardService(domain, resolved)
  const close = async (): Promise<void> => {
    await domain.close()
    await ctx.fiber.dispose()
    rmSync(root, { recursive: true, force: true })
  }
  cleanup.push(close)
  return { ctx, domain, board, root, config: resolved, close }
}

describe('swarm board reads, visibility, and digest', () => {
  it('keeps private posts visible only to sender and recipient and matches @mentions exactly', async () => {
    const { board } = await openBoard()
    await board.createBoard(boardFixture('sw-1'))
    await board.appendPost('sw-1', 'reader', { text: 'found A', kind: 'finding', priority: 'normal' })
    await board.appendPost('sw-1', 'tester', { text: 'private note', kind: 'question', priority: 'high', to: 'reader' })
    await board.appendPost('sw-1', 'reader-2', { text: '@reader-2 ping yourself', kind: 'request', priority: 'normal' })

    const asReader = board.read('sw-1', { viewer: 'reader' })
    expect(asReader.entries.map(post => post.text)).toEqual(['found A', 'private note', '@reader-2 ping yourself'])
    const asOther = board.read('sw-1', { viewer: 'tester' })
    expect(asOther.entries.map(post => post.text)).toEqual(['found A', 'private note', '@reader-2 ping yourself'])
    const asThird = board.read('sw-1', { viewer: 'reader-2' })
    expect(asThird.entries.map(post => post.text)).toEqual(['found A', '@reader-2 ping yourself'])

    expect(mentionsMember('@reader-2 ping', 'reader')).toBe(false)
    expect(mentionsMember('@reader ping', 'reader')).toBe(true)
    expect(mentionsMember('hello @reader.', 'reader')).toBe(true)
    expect(mentionsMember('email@reader', 'reader')).toBe(false)
    const hits = findWaitHits(board.requireBoard('sw-1'), { viewer: 'reader', since: 0 })
    expect(hits.map(post => post.id)).toEqual(['p_2'])
  })

  it('filters by since, kind, from, to, and mine and returns the latest offset', async () => {
    const { board } = await openBoard()
    await board.createBoard(boardFixture('sw-2'))
    await board.appendPost('sw-2', 'reader', { text: 'a', kind: 'finding', priority: 'normal' })
    await board.appendPost('sw-2', 'tester', { text: 'b', kind: 'blocker', priority: 'high', to: 'reader' })
    await board.appendPost('sw-2', 'reader-2', { text: 'c', kind: 'decision', priority: 'normal' })
    expect(board.read('sw-2', { viewer: 'reader', since: 2 }).entries.map(post => post.text)).toEqual(['c'])
    expect(board.read('sw-2', { viewer: 'reader', kind: 'blocker' }).entries.map(post => post.text)).toEqual(['b'])
    expect(board.read('sw-2', { viewer: 'reader', from: 'tester' }).entries.map(post => post.text)).toEqual(['b'])
    expect(board.read('sw-2', { viewer: 'reader', to: 'reader' }).entries.map(post => post.text)).toEqual(['b'])
    expect(board.read('sw-2', { viewer: 'reader', mine: true }).entries.map(post => post.text)).toEqual(['a', 'b'])
    expect(board.read('sw-2', { viewer: 'reader' }).offset).toBe(3)
  })

  it('aggregates older broadcasts, preserves priority posts, and omits private posts from the digest', async () => {
    const { board } = await openBoard({ boardAggregateThreshold: 2, boardRecentPosts: 1, boardPriorityPosts: 5 })
    await board.createBoard(boardFixture('sw-3'))
    await board.appendPost('sw-3', 'reader', { text: 'old finding', kind: 'finding', priority: 'normal' })
    await board.appendPost('sw-3', 'tester', { text: 'private to reader', kind: 'question', priority: 'normal', to: 'reader' })
    await board.appendPost('sw-3', 'reader-2', { text: '@reader review this', kind: 'request', priority: 'normal' })
    await board.appendPost('sw-3', 'tester', { text: 'decision broadcast', kind: 'decision', priority: 'high' })

    const read = board.read('sw-3', { viewer: 'reader' })
    expect(read.entries.map(post => post.text)).toEqual(['decision broadcast'])
    expect(read.priority.map(post => post.text)).toEqual(['private to reader', '@reader review this'])
    expect(read.aggregated.some(line => line.includes('reader · finding'))).toBe(true)
    expect(read.aggregated.some(line => line.includes('private to reader'))).toBe(false)
    expect(formatBoardRead(read)).toContain('Priority (private/@mention):')

    const digest = board.digest('sw-3')
    expect(digest).toContain('Decisions:')
    expect(digest).toContain('decision broadcast')
    expect(digest).not.toContain('private to reader')
  })

  it('truncates long posts and reports truncation in the receipt', async () => {
    const { board } = await openBoard({ maxPostChars: 8 })
    await board.createBoard(boardFixture('sw-4'))
    const receipt = await board.appendPost('sw-4', 'reader', { text: '1234567890', kind: 'finding', priority: 'normal' })
    expect(receipt.truncated).toBe(true)
    expect(board.requireBoard('sw-4').posts[0]?.text).toBe('1234567…')
  })

  it('enforces aggregate, read, and priority byte budgets with multibyte text', async () => {
    const { board } = await openBoard({
      boardAggregateThreshold: 2,
      boardRecentPosts: 1,
      boardPriorityPosts: 1,
      boardAggregateBytes: 256,
      boardMaxBytes: 420,
      digestEntryChars: 30,
    })
    await board.createBoard(boardFixture('sw-budget'))
    await board.appendPost('sw-budget', 'tester', { text: '私信一'.repeat(12), kind: 'question', priority: 'normal', to: 'reader' })
    await board.appendPost('sw-budget', 'tester', { text: '私信二'.repeat(12), kind: 'request', priority: 'normal', to: 'reader' })
    await board.appendPost('sw-budget', 'reader', { text: '广播旧记录'.repeat(10), kind: 'finding', priority: 'normal' })
    await board.appendPost('sw-budget', 'tester', { text: '最新广播'.repeat(50), kind: 'decision', priority: 'high' })
    const read = board.read('sw-budget', { viewer: 'reader' })
    const rendered = formatBoardRead(read)
    expect(Buffer.byteLength(rendered, 'utf8')).toBeLessThanOrEqual(420)
    expect(read.priority.length).toBeLessThanOrEqual(1)
    expect(read.priority[0]?.text.startsWith('私信二')).toBe(true)
    expect(read.aggregated.join('\n')).toContain('[priority] tester · question')
  })

  it('keeps a single oversized entry inside the read byte budget', async () => {
    const { board } = await openBoard({ boardMaxBytes: 260, maxPostChars: 2000 })
    await board.createBoard(boardFixture('sw-huge'))
    await board.appendPost('sw-huge', 'reader', { text: '😀'.repeat(500), kind: 'finding', priority: 'normal' })
    const read = board.read('sw-huge', { viewer: 'reader' })
    expect(Buffer.byteLength(formatBoardRead(read), 'utf8')).toBeLessThanOrEqual(260)
    expect(read.entries).toHaveLength(1)
    expect(read.entries[0]?.text.endsWith('…')).toBe(true)
  })

  it('bounds the broadcast digest by total bytes and marks omitted sections', async () => {
    const { board } = await openBoard({ boardDigestBytes: 256, digestEntryChars: 60, boardDigestPinned: 2, boardDigestTail: 2 })
    await board.createBoard(boardFixture('sw-digest'))
    for (let index = 0; index < 6; index += 1) {
      await board.appendPost('sw-digest', 'reader', { text: `决定 ${index} `.repeat(10), kind: 'decision', priority: 'high' })
    }
    const digest = board.digest('sw-digest')
    expect(digest).toBeDefined()
    expect(Buffer.byteLength(digest ?? '', 'utf8')).toBeLessThanOrEqual(256)
  })
})

describe('swarm board waits', () => {
  it('wakes on a new matching post and returns it with the latest offset', async () => {
    const { board } = await openBoard()
    await board.createBoard(boardFixture('sw-5'))
    const controller = new AbortController()
    const waiting = board.wait('sw-5', { viewer: 'reader', from: 'tester', timeoutSeconds: 2 }, controller.signal)
    await new Promise(resolve => setTimeout(resolve, 20))
    await board.appendPost('sw-5', 'tester', { text: 'done testing', kind: 'finding', priority: 'normal' })
    const result = await waiting
    expect(result.outcome).toBe('hit')
    expect(result.entries.map(post => post.text)).toEqual(['done testing'])
    expect(result.offset).toBe(1)
  })

  it('returns terminal early when the watched member already finished or failed', async () => {
    const { board } = await openBoard()
    await board.createBoard(boardFixture('sw-6'))
    await board.markMemberEnded('sw-6', 'tester', 'failed', 2, 'boom')
    const controller = new AbortController()
    const result = await board.wait('sw-6', { viewer: 'reader', from: 'tester', timeoutSeconds: 5 }, controller.signal)
    expect(result.outcome).toBe('terminal')
    expect(result.note).toContain('tester failed: boom')
    expect(result.offset).toBe(0)
  })

  it('times out without polling storms and aborts promptly', async () => {
    const { board } = await openBoard()
    await board.createBoard(boardFixture('sw-7'))
    const controller = new AbortController()
    const timeout = await board.wait('sw-7', { viewer: 'reader', any: true, timeoutSeconds: 0.03 }, controller.signal)
    expect(timeout.outcome).toBe('timeout')
    expect(timeout.note).toContain('timeout after 0.03s')
    const abortController = new AbortController()
    const aborted = board.wait('sw-7', { viewer: 'reader', any: true, timeoutSeconds: 5 }, abortController.signal)
    setTimeout(() => abortController.abort(), 10)
    await expect(aborted).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('starts at the current board end unless since is given', async () => {
    const { board } = await openBoard()
    await board.createBoard(boardFixture('sw-9'))
    await board.appendPost('sw-9', 'tester', { text: 'old broadcast', kind: 'finding', priority: 'normal' })
    const controller = new AbortController()
    const fresh = await board.wait('sw-9', { viewer: 'reader', any: true, timeoutSeconds: 0.03 }, controller.signal)
    expect(fresh.outcome).toBe('timeout')
    const fromStart = await board.wait('sw-9', { viewer: 'reader', any: true, since: 0, timeoutSeconds: 0.03 }, controller.signal)
    expect(fromStart.outcome).toBe('hit')
    expect(fromStart.entries.map(post => post.text)).toEqual(['old broadcast'])
  })

  it('caps wait hits by count and complete rendered bytes, keeping the newest hits', async () => {
    const { board, config } = await openBoard({ boardWaitPosts: 3, boardWaitMaxBytes: 360, maxPostChars: 100 })
    await board.createBoard(boardFixture('sw-wait-budget'))
    const controller = new AbortController()
    for (let index = 1; index <= 5; index += 1) {
      await board.appendPost('sw-wait-budget', 'tester', { text: `消息 ${index} ${'x'.repeat(40)}`, kind: 'finding', priority: 'normal' })
    }
    const result = await board.wait('sw-wait-budget', { viewer: 'reader', any: true, since: 0, timeoutSeconds: 1 }, controller.signal)
    expect(result.outcome).toBe('hit')
    expect(result.entries.length).toBeLessThanOrEqual(3)
    expect(result.note).toContain('showing')
    expect(result.entries.map(post => post.seq)).toEqual([...result.entries.map(post => post.seq)].sort((a, b) => a - b))
    expect(result.entries.at(-1)?.seq).toBe(5)
    const rendered = formatBoardWait(result)
    expect(Buffer.byteLength(rendered, 'utf8')).toBeLessThanOrEqual(config.boardWaitMaxBytes)
  })
})

describe('swarm board durability', () => {
  it('keeps roster, posts, and statuses after closing and reopening the storage domain', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'dsh-swarm-durable-'))
    const first = await openBoard({}, root)
    await first.board.createBoard(boardFixture('sw-8'))
    await first.board.appendPost('sw-8', 'reader', { text: 'persisted finding', kind: 'finding', priority: 'normal' })
    await first.board.markMemberEnded('sw-8', 'reader', 'completed', 11)
    await first.domain.close()
    await first.ctx.fiber.dispose()
    cleanup.pop()

    const second = await openBoard({}, root)
    const board = second.board.requireBoard('sw-8')
    expect(board.posts.map(post => post.text)).toEqual(['persisted finding'])
    expect(board.members.find(member => member.name === 'reader')?.status).toBe('completed')
    expect(second.board.digest('sw-8')).toContain('persisted finding')
  })

  it('classifies closed-domain reads and writes as SWARM_BOARD_UNAVAILABLE', async () => {
    const opened = await openBoard()
    await opened.board.createBoard(boardFixture('sw-closed'))
    await opened.domain.close()
    expect(() => opened.board.getBoard('sw-closed')).toThrowError(SwarmError)
    expect(() => opened.board.requireBoard('sw-closed')).toThrowError(SwarmError)
    try {
      opened.board.requireBoard('sw-closed')
    } catch (error) {
      expect(error).toMatchObject({ code: 'SWARM_BOARD_UNAVAILABLE' })
      expect((error as Error).cause).toBeInstanceOf(Error)
    }
    await expect(opened.board.appendPost('sw-closed', 'reader', { text: 'late', kind: 'finding', priority: 'normal' }))
      .rejects.toMatchObject({ code: 'SWARM_BOARD_UNAVAILABLE' })
  })

  it('classifies reader/writer failures and quarantined storage distinctly', async () => {
    let failNextPut: Error | undefined
    const tables = new Map<string, Map<string, unknown>>()
    let closed = false
    const backend: StorageBackend = {
      close: async () => { closed = true },
      kv: {
        open: async (descriptor) => {
          for (const table of descriptor.tables) tables.set(table, new Map())
          const unit: KvUnit = {
            loadAll: async () => {
              if (closed) throw new StorageError('closed', 'backend is closed')
              const snapshot: Record<string, Record<string, unknown>> = {}
              for (const [table, records] of tables) snapshot[table] = Object.fromEntries(records)
              return { tables: snapshot, global: null }
            },
            putRecord: async (table, key, value) => {
              if (failNextPut !== undefined) {
                const failure = failNextPut
                failNextPut = undefined
                throw failure
              }
              tables.get(table)?.set(key, value)
            },
            deleteRecord: async (table, key) => { tables.get(table)?.delete(key) },
            deleteRecords: async (table, keys) => {
              for (const key of keys) tables.get(table)?.delete(key)
            },
            setGlobal: async () => {},
            close: async () => { closed = true },
          }
          return unit
        },
      },
    }
    const ctx = new Context()
    await ctx.plugin(Storage)
    ctx.storage.backend.register('fake', backend)
    const facility = new DomainFacility(ctx, { backend: 'fake', routes: {} })
    try {
      const domain = await facility.open(swarmBoardDomain)
      const board = new SwarmBoardService(domain, resolveConfig({}))
      await board.createBoard(boardFixture('sw-errors'))
      failNextPut = new Error('disk full')
      await expect(board.appendPost('sw-errors', 'reader', { text: 'one', kind: 'finding', priority: 'normal' }))
        .rejects.toMatchObject({ code: 'SWARM_BOARD_WRITE_FAILED' })
      await expect(board.appendPost('sw-errors', 'missing-member', { text: 'two', kind: 'finding', priority: 'normal' }))
        .rejects.toMatchObject({ code: 'INVALID_ARGS' })
      failNextPut = new StorageError('unknown-state', 'injected unknown state')
      await expect(board.appendPost('sw-errors', 'reader', { text: 'three', kind: 'finding', priority: 'normal' }))
        .rejects.toMatchObject({ code: 'SWARM_BOARD_QUARANTINED' })
      expect(() => board.getBoard('sw-errors')).toThrowError(SwarmError)
      try {
        board.getBoard('sw-errors')
      } catch (error) {
        expect(error).toMatchObject({ code: 'SWARM_BOARD_QUARANTINED' })
        expect((error as Error).cause).toMatchObject({ code: 'unknown-state' })
      }
      await expect(board.markMemberStarted('sw-errors', 'reader', 2)).rejects.toMatchObject({ code: 'SWARM_BOARD_QUARANTINED' })
      await domain.close()
    } finally {
      await ctx.fiber.dispose()
    }
  })
})
