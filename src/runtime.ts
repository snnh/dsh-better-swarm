/** Plugin-scoped cancellation and active task tracking. @module @snnh/dsh-swarm/runtime */
import { HarnessError } from '@deepseek-ai/dsh-error'
import { SwarmAbortError } from './error.ts'

function reasonMessage(reason: unknown): string | undefined {
  if (reason === undefined) return undefined
  if (reason instanceof Error && reason.message.length > 0) return reason.message
  if (typeof reason === 'object' && reason !== null) {
    const message: unknown = Reflect.get(reason, 'message')
    if (typeof message === 'string' && message.length > 0) return message
  }
  return undefined
}

/** Tracks active swarm tool executions so plugin unload can cancel and drain them. */
export class SwarmRuntime {
  private readonly controller = new AbortController()
  private readonly tasks = new Set<Promise<unknown>>()

  /** Cancellation owned by the plugin lifetime. */
  get signal(): AbortSignal {
    return this.controller.signal
  }

  /**
   * Execute one tool operation under the link of caller and plugin cancellation.
   * @param callerSignal - signal supplied by the tool runtime.
   * @param operation - work receiving the combined signal.
   * @returns the operation result.
   */
  track<T>(callerSignal: AbortSignal, operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const signal = AbortSignal.any([callerSignal, this.controller.signal])
    const task = operation(signal).catch((error: unknown) => {
      if (!signal.aborted) throw error
      if (error instanceof HarnessError) throw error
      if (error !== signal.reason && !(error instanceof Error && error.name === 'AbortError')) throw error
      throw new SwarmAbortError(reasonMessage(signal.reason) ?? reasonMessage(error) ?? 'Swarm operation was aborted', { cause: error })
    })
    this.tasks.add(task)
    void task.then(() => { this.tasks.delete(task) }, () => { this.tasks.delete(task) })
    return task
  }

  /** Abort active work and wait for every tracked task to settle. */
  async dispose(): Promise<void> {
    this.controller.abort()
    await Promise.allSettled([...this.tasks])
  }
}
