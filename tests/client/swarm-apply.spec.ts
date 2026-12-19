import { Context, Service } from '@deepseek-ai/cordis'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { apply, inject } from '../../src/client/index.ts'
import { en, NS } from '../../src/client/locales.ts'
import type { SwarmKey } from '../../src/client/locales.ts'
import { SwarmBoardToolRow } from '../../src/client/SwarmBoardToolRow.tsx'
import { SwarmModePane, SwarmModeToggle } from '../../src/client/SwarmModeToggle.tsx'
import { SwarmActivityContent, SwarmActivityIcon } from '../../src/client/SwarmPanel.tsx'
import { SwarmToolCard } from '../../src/client/SwarmToolCard.tsx'
import { SwarmView } from '../../src/client/SwarmView.tsx'
import { SwarmConfigPage } from '../../src/client/SwarmConfigPage.tsx'
import type { SwarmProjectionView } from '../../src/swarm-types.ts'

interface SlotEntry {
  options: { name: string; key?: string; id?: string; locale?: string; inject?: (sessionId: string) => unknown }
  component: unknown
}

class FakeSlots extends Service {
  entries: SlotEntry[] = []
  constructor(ctx: Context) {
    super(ctx, 'slots')
  }
  inject(_name: string, callback: () => unknown) {
    return this.ctx.effect(() => {
      const result = callback()
      const disposers: Array<(() => void) | undefined> = []
      if (result !== null && typeof result === 'object' && Symbol.iterator in result) {
        for (const item of result as Iterable<() => void>) disposers.push(item)
      } else if (typeof result === 'function') {
        disposers.push(result as () => void)
      }
      return () => {
        for (const dispose of disposers.reverse()) dispose?.()
      }
    }, `fake slots.inject ${_name}`)
  }
  register(options: SlotEntry['options'], component: unknown) {
    return this.ctx.effect(() => {
      const entry: SlotEntry = { options, component }
      this.entries.push(entry)
      return () => {
        const index = this.entries.indexOf(entry)
        if (index >= 0) this.entries.splice(index, 1)
      }
    }, `fake slots.register ${options.name}`)
  }
}

interface FakeLocale {
  active: string
  revision: number
  registered: Array<{ ns: string; dictionaries: Record<string, Record<string, string>> }>
  listeners: Set<() => void>
  register: (ns: string, dictionaries: Record<string, Record<string, string>>) => () => void
  bind: (ns: string) => (key: SwarmKey, params?: Record<string, string | number>) => string
  getSnapshot: () => { revision: number; locale: string }
  subscribe: (listener: () => void) => () => void
  setLocale: (id: string) => void
}

function createFakeLocale(): FakeLocale {
  const locale: FakeLocale = {
    active: 'en',
    revision: 0,
    registered: [],
    listeners: new Set(),
    register(ns, dictionaries) {
      const entry = { ns, dictionaries }
      locale.registered.push(entry)
      return () => {
        const index = locale.registered.indexOf(entry)
        if (index >= 0) locale.registered.splice(index, 1)
      }
    },
    bind(ns) {
      return (key, params = {}) => {
        const entry = locale.registered.find(candidate => candidate.ns === ns)
        const dictionary = entry?.dictionaries[locale.active] ?? entry?.dictionaries.en
        let text = dictionary?.[key] ?? en[key]
        for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
        return text
      }
    },
    getSnapshot: () => ({ revision: locale.revision, locale: locale.active }),
    subscribe(listener) {
      locale.listeners.add(listener)
      return () => { locale.listeners.delete(listener) }
    },
    setLocale(id) {
      locale.active = id
      locale.revision += 1
      for (const listener of [...locale.listeners]) listener()
    },
  }
  return locale
}

function view(): SwarmProjectionView {
  return {
    mode: true,
    swarms: [
      {
        id: 'sw-1a2b3c4d',
        createdAt: 100,
        updatedAt: 200,
        members: [{ index: 1, name: 'alpha', provider: 'mock', model: 'm1', taskExcerpt: 'inspect parser', status: 'completed', endedAt: 200 }],
        posts: [],
        outcome: 'completed',
        endedAt: 200,
      },
    ],
  }
}

async function bench() {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  const slots = new FakeSlots(ctx)
  const locale = createFakeLocale()
  ctx.provide('locale', locale as never)
  ctx.provide('remote', { commands: { execute: vi.fn() } } as never)
  ctx.provide('remote.commands', { execute: vi.fn() } as never)
  const list = createSnapshotStore<{ projectionsBySession: Record<string, { values: { swarm?: SwarmProjectionView } }> }>({ projectionsBySession: {} })

  const openSession = vi.fn()
  ctx.provide('sessions', { list, subagentAddress: () => undefined } as never)
  ctx.provide('uiWorkspace', { openSession } as never)
  const configListeners = new Set<() => void>()
  const configScope = {
    getSnapshot: () => ({ status: 'ready' as const, value: { maxConcurrentMembers: 4 }, base: undefined, user: undefined, revision: 1, writable: true }),
    subscribe: (listener: () => void) => { configListeners.add(listener); return () => { configListeners.delete(listener) } },
    mutate: vi.fn(async () => true),
  }
  const configForm = {
    getSnapshot: configScope.getSnapshot,
    subscribe: configScope.subscribe,
    mutate: configScope.mutate,
    set: vi.fn(async () => true),
    unset: vi.fn(async () => true),
  }
  ctx.provide('configForms', {
    get: () => configForm,
    whileServed: (_namespaces: readonly string[], register: () => () => void) => {
      const off = register()
      return () => { off() }
    },
  } as never)
  const removal = vi.fn()
  const register = vi.fn((options: unknown) => { void options; return removal })
  ctx.provide('sessionPanelActivities', { register } as never)
  const fiber = ctx.plugin({ inject: [...inject], apply })
  await fiber.await()
  await vi.waitFor(() => {
    expect(slots.entries.some(entry => entry.options.name === 'conversation.input.model.pane')).toBe(true)
    expect(slots.entries.some(entry => entry.options.name === 'conversation.input.model.options')).toBe(true)
    expect(register).toHaveBeenCalled()
    expect(slots.entries.some(entry => entry.options.name === 'conversation.view')).toBe(true)
    expect(slots.entries.some(entry => entry.options.name === 'plugins.row.config')).toBe(true)
  })
  return { ctx, fiber, slots: slots, locale, list, register, removal, openSession, configScope }
}

describe('Swarm Client plugin registration', () => {
  it('registers dictionaries, tool views, menu controls, and panel activity with disposal', async () => {
    const b = await bench()
    expect(inject).toEqual(['slots', 'locale'])
    expect(b.locale.registered).toHaveLength(1)
    expect(b.locale.registered[0]?.ns).toBe(NS)
    expect(Object.keys(b.locale.registered[0]?.dictionaries ?? {})).toEqual(['zh', 'en'])

    const toolEntries = b.slots.entries.filter(entry => entry.options.name === 'tool.call.toolview')
    expect(toolEntries.map(entry => entry.options.key).sort()).toEqual(['spawn_swarm', 'swarm_board_post', 'swarm_board_read', 'swarm_wait'])
    expect(toolEntries.every(entry => entry.options.locale === 'swarm')).toBe(true)
    expect(toolEntries.find(entry => entry.options.key === 'spawn_swarm')?.component).toBe(SwarmToolCard)
    expect(toolEntries.find(entry => entry.options.key === 'swarm_board_post')?.component).toBe(SwarmBoardToolRow)

    const optionsEntry = b.slots.entries.find(entry => entry.options.name === 'conversation.input.model.options')
    expect(optionsEntry?.options).toMatchObject({ id: 'swarm', locale: 'swarm' })
    expect(optionsEntry?.component).toBe(SwarmModeToggle)
    const paneEntry = b.slots.entries.find(entry => entry.options.name === 'conversation.input.model.pane')
    expect(paneEntry?.options).toMatchObject({ key: 'swarm', locale: 'swarm' })
    expect(paneEntry?.component).toBe(SwarmModePane)

    const iconEntry = b.slots.entries.find(entry => entry.options.name === 'conversation.session.panel.activity.icon')
    expect(iconEntry?.options.key).toBe('swarm')
    expect(iconEntry?.component).toBe(SwarmActivityIcon)
    const contentEntry = b.slots.entries.find(entry => entry.options.name === 'conversation.session.panel.activity.item.content')
    expect(contentEntry?.options).toMatchObject({ key: 'swarm', locale: 'swarm' })
    expect(contentEntry?.component).toBe(SwarmActivityContent)

    const viewEntry = b.slots.entries.find(entry => entry.options.name === 'conversation.view')
    expect(viewEntry?.options).toMatchObject({ id: 'swarm', order: 20, locale: 'swarm' })
    expect(viewEntry?.component).toBe(SwarmView)
    const viewFace = viewEntry?.options.inject?.('session-1') as { openTranscript: (childId: string) => void }
    viewFace.openTranscript('child-1')
    expect(b.openSession).toHaveBeenCalledWith('child-1')

    const configEntry = b.slots.entries.find(entry => entry.options.name === 'plugins.row.config')
    expect(configEntry?.options).toMatchObject({ key: '@snnh/dsh-better-swarm#swarm', locale: 'swarm' })
    expect(configEntry?.component).toBe(SwarmConfigPage)

    expect(b.register).toHaveBeenCalledTimes(1)
    const activity = b.register.mock.calls[0]?.[0] as {
      id: string; order: number; showOnIsland: boolean; title: () => string
      observe: (sessionId: string) => { getSnapshot: () => unknown[]; subscribe: (listener: () => void) => () => void }
    }
    expect(activity).toMatchObject({ id: 'swarm', order: 260, showOnIsland: true })
    expect(activity.title()).toBe('Better Swarm')
    b.locale.setLocale('zh')
    expect(activity.title()).toBe('Better Swarm 协作')

    await b.fiber.dispose()
    expect(b.slots.entries).toEqual([])
    expect(b.locale.registered).toEqual([])
    expect(b.removal).toHaveBeenCalledTimes(1)
  })

  it('executes /swarm commands and localizes failure messages', async () => {
    const b = await bench()
    const paneEntry = b.slots.entries.find(entry => entry.options.name === 'conversation.input.model.pane')
    const injected = paneEntry?.options.inject?.('session-1') as { selectSwarmMode: (enabled: boolean) => Promise<string | null> }
    const execute = vi.fn()
    ;(b.ctx as never as { remote: { commands: { execute: typeof execute } } }).remote.commands.execute = execute
    execute.mockResolvedValue({ ok: true, value: { result: { kind: 'success' } } })
    await expect(injected.selectSwarmMode(true)).resolves.toBeNull()
    expect(execute).toHaveBeenLastCalledWith('session-1', '/swarm on', [])
    await expect(injected.selectSwarmMode(false)).resolves.toBeNull()
    expect(execute).toHaveBeenLastCalledWith('session-1', '/swarm off', [])

    execute.mockResolvedValue({ ok: false, error: { message: 'denied by host' } })
    await expect(injected.selectSwarmMode(true)).resolves.toBe('denied by host')

    execute.mockResolvedValue({ ok: true, value: undefined })
    await expect(injected.selectSwarmMode(true)).resolves.toBe('The /swarm command is not available in this session.')
    b.locale.setLocale('zh')
    await expect(injected.selectSwarmMode(true)).resolves.toBe('当前会话无法使用 /swarm 命令。')

    execute.mockResolvedValue({ ok: true, value: { result: { kind: 'error', text: 'no root session' } } })
    await expect(injected.selectSwarmMode(true)).resolves.toBe('no root session')

    execute.mockResolvedValue({ ok: true, value: { result: { kind: 'error' } } })
    await expect(injected.selectSwarmMode(true)).resolves.toBe('/swarm 命令执行失败。')
    b.locale.setLocale('en')
    await expect(injected.selectSwarmMode(true)).resolves.toBe('The /swarm command failed.')
  })

  it('caches activity snapshots by projection identity and locale revision and subscribes to both', async () => {
    const b = await bench()
    const activity = b.register.mock.calls[0]?.[0] as {
      observe: (sessionId: string) => {
        getSnapshot: () => Array<{ id: string; text: string }>
        subscribe: (listener: () => void) => () => void
      }
    }
    const observer = activity.observe('session-1')
    expect(observer.getSnapshot()).toEqual([])

    const projection = view()
    b.list.set({ projectionsBySession: { 'session-1': { values: { swarm: projection } } } })
    const first = observer.getSnapshot()
    expect(first).toHaveLength(1)
    expect(first[0]?.text).toBe('Swarm 1a2b3c4d · 1/1 done')
    expect(observer.getSnapshot()).toBe(first)

    b.list.set({ projectionsBySession: { 'session-1': { values: { swarm: { ...projection, mode: false } } } } })
    const second = observer.getSnapshot()
    expect(second).not.toBe(first)

    b.locale.setLocale('zh')
    const localized = observer.getSnapshot()
    expect(localized[0]?.text).toBe('Swarm 1a2b3c4d · 1/1 完成')

    const listener = vi.fn()
    const sessionsUnsubscribe = vi.fn()
    const localeUnsubscribe = vi.fn()
    const originalSubscribe = b.list.subscribe.bind(b.list)
    const sessionSpy = vi.spyOn(b.list, 'subscribe').mockImplementation((callback) => {
      const off = originalSubscribe(callback)
      return () => { sessionsUnsubscribe(); off() }
    })
    const localeSpy = vi.spyOn(b.locale, 'subscribe').mockImplementation((callback) => {
      const off = FakeLocaleSubscribe(b.locale, callback)
      return () => { localeUnsubscribe(); off() }
    })
    const off = observer.subscribe(listener)
    expect(sessionSpy).toHaveBeenCalledTimes(1)
    expect(localeSpy).toHaveBeenCalledTimes(1)
    off()
    expect(sessionsUnsubscribe).toHaveBeenCalledTimes(1)
    expect(localeUnsubscribe).toHaveBeenCalledTimes(1)
  })
})

function FakeLocaleSubscribe(locale: FakeLocale, listener: () => void): () => void {
  locale.listeners.add(listener)
  return () => { locale.listeners.delete(listener) }
}
