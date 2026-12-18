import { describe, expect, it } from 'vitest'
import { SwarmRuntime } from '../src/runtime.ts'
import { SwarmError } from '../src/error.ts'

describe('SwarmRuntime lifecycle', () => {
  it('rejects new tasks once disposal begins and waits for every tracked task', async () => {
    const runtime = new SwarmRuntime()
    const release = Promise.withResolvers<void>()
    let firstSignal: AbortSignal | undefined
    const first = runtime.track(new AbortController().signal, async (signal) => {
      firstSignal = signal
      await release.promise
      signal.throwIfAborted()
      return 'first'
    })
    const second = runtime.track(new AbortController().signal, async () => {
      await release.promise
      return 'second'
    })
    let disposed = false
    const disposal = runtime.dispose().then(() => { disposed = true })
    const rejected = runtime.track(new AbortController().signal, async () => 'late')
    await expect(rejected).rejects.toMatchObject({ code: 'SWARM_DISABLED', name: 'SwarmError' })
    await expect(rejected).rejects.toBeInstanceOf(SwarmError)
    expect(firstSignal?.aborted).toBe(true)
    expect(disposed).toBe(false)
    release.resolve()
    await disposal
    expect(disposed).toBe(true)
    await expect(first).rejects.toMatchObject({ code: 'ABORTED' })
    await expect(second).resolves.toBe('second')
  })

  it('normalizes abort errors from caller and plugin cancellation to ABORTED', async () => {
    const runtime = new SwarmRuntime()
    const caller = new AbortController()
    const pending = runtime.track(caller.signal, async (signal) => {
      caller.abort(new Error('caller stopped'))
      signal.throwIfAborted()
      return 'unreachable'
    })
    await expect(pending).rejects.toMatchObject({ code: 'ABORTED', name: 'AbortError' })
    await runtime.dispose()
  })
})
