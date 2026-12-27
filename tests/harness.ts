import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { onTestFinished } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { Fiber } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import { brandString } from '@deepseek-ai/dsh-brand'
import CommandRuntime from '@deepseek-ai/dsh-commands'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'
import type { GenerateOptions, LlmResolvedModelInfo, StreamChunk, ToolCallId, ToolSchema } from '@deepseek-ai/dsh-llm'
import type { SessionId } from '@deepseek-ai/dsh-session'
import Storage from '@deepseek-ai/dsh-storage'
import * as StorageDomain from '@deepseek-ai/dsh-storage-domain'
import * as StorageJson from '@deepseek-ai/dsh-storage-json'
import SubagentRuntime from '@deepseek-ai/dsh-subagent'
import * as SubagentSpawn from '@deepseek-ai/dsh-subagent-spawn-in-process'
import { executeToolFixture } from '@deepseek-ai/dsh-tool-testkit'
import * as plugin from '../src/index.ts'
import type { Config } from '../src/config.ts'

/** Return a successful text-only response stream. */
export function textResponse(text: string): StreamChunk[] {
  return [
    { type: 'block-start', index: 0, blockType: 'text' },
    { type: 'text-delta', index: 0, text },
    { type: 'block-end', index: 0, block: { type: 'text', text } },
    { type: 'usage', usage: { inputTokens: 10, outputTokens: text.length } },
    { type: 'finish', reason: { kind: 'stop' } },
  ]
}

/** Return a response stream containing one tool call. */
export function toolCallResponse(rawCallId: string, name: string, args: object): StreamChunk[] {
  const callId = brandString<ToolCallId>(rawCallId)
  const argumentsJson = JSON.stringify(args)
  return [
    { type: 'block-start', index: 0, blockType: 'tool-call' },
    { type: 'tool-call-delta', index: 0, id: callId, name, argumentsDelta: argumentsJson.slice(0, 5) },
    { type: 'tool-call-delta', index: 0, id: callId, argumentsDelta: argumentsJson.slice(5) },
    { type: 'block-end', index: 0, block: { type: 'tool-call', id: callId, name, arguments: argumentsJson } },
    { type: 'usage', usage: { inputTokens: 10, outputTokens: 5 } },
    { type: 'finish', reason: { kind: 'tool-calls' } },
  ]
}

/** Return a failed response stream using a terminal error finish. */
export function errorResponse(code: string, message: string): StreamChunk[] {
  return [
    { type: 'finish', reason: { kind: 'error', failure: { code, message } } },
  ]
}

/** Adapter driven by a per-request handler; tests inspect recorded requests. */
export class HandlerAdapter extends LlmAdapter {
  readonly requests: GenerateOptions[] = []

  constructor(private readonly handler: (options: GenerateOptions) => StreamChunk[] | Promise<StreamChunk[]>) {
    super()
  }

  override resolveModel(provider: string, model: string): Promise<LlmResolvedModelInfo> {
    return Promise.resolve({ provider, id: model, name: model })
  }

  async * stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    this.requests.push(options)
    const chunks = await this.handler(options)
    for (const chunk of chunks) {
      if (options.signal?.aborted) throw new DOMException('aborted', 'AbortError')
      yield chunk
    }
  }
}

/** Text content of a request message. */
export function messageText(message: GenerateOptions['messages'][number]): string {
  return message.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('\n')
}

/** All text in a request's messages. */
export function requestText(options: GenerateOptions): string {
  return options.messages.map(messageText).join('\n')
}

/** Return the text after the member prompt's final `Task:` label. */
export function memberTaskText(options: GenerateOptions): string {
  const text = requestText(options)
  const marker = '\nTask:\n'
  const index = text.lastIndexOf(marker)
  return index === -1 ? '' : text.slice(index + marker.length)
}

/** Multi-line text of one tool result. */
export function toolResultText(result: { content: readonly { type: string; text?: string }[] }): string {
  return result.content.filter(block => block.type === 'text').map(block => block.text).join('')
}

/** Options for one full swarm runtime harness. */
export interface SwarmHarnessOptions {
  readonly config?: Config
  readonly maxActiveSubagents?: number
  readonly maxDepth?: number
  readonly handler?: (options: GenerateOptions) => StreamChunk[] | Promise<StreamChunk[]>
}

/** Mounted swarm runtime ready for tool calls against a mock model provider. */
export interface SwarmHarness {
  readonly ctx: Context
  readonly parent: Agent
  readonly adapter: HandlerAdapter
  readonly stateDir: string
  readonly pluginFiber: Fiber
  call(name: string, args: unknown, options?: { signal?: AbortSignal; agent?: Agent }): Promise<Awaited<ReturnType<typeof executeToolFixture>>>
  command(agent: Agent, line: string): Promise<Awaited<ReturnType<Context['commands']['execute']>>>
}

const callIds = new Map<Context, number>()

/** Mount the real DSH loop, subagent runtime, storage domain, and swarm plugin. */
export async function setupSwarm(options: SwarmHarnessOptions = {}): Promise<SwarmHarness> {
  const root = mkdtempSync(path.join(tmpdir(), 'dsh-swarm-runtime-'))
  const stateDir = path.join(root, 'storages')
  const ctx = new Context()
  onTestFinished(async () => {
    await ctx.fiber.dispose()
    rmSync(root, { recursive: true, force: true })
  })
  await mountAgentLoopTestDependencies(ctx, { workingDirectory: true })
  await ctx.plugin(AgentLoop, {})
  await ctx.plugin(CommandRuntime)
  await ctx.plugin(Storage)
  await ctx.plugin(StorageJson, { root: stateDir })
  await ctx.plugin(StorageDomain, { backend: 'json' })
  await ctx.plugin(SubagentRuntime, {
    maxActiveSubagents: options.maxActiveSubagents ?? 8,
    maxDepth: options.maxDepth ?? 1,
  })
  await ctx.plugin(SubagentSpawn, { providerName: 'spawn' })
  const adapter = new HandlerAdapter(options.handler ?? (() => textResponse('ok')))
  ctx.llm.registerAdapter(['mock'], adapter)
  const pluginFiber = await ctx.plugin(plugin, options.config ?? {})
  const { agent: parent } = await ctx.agents.create({ sessionId: brandString<SessionId>('parent'), agentOptions: { provider: 'mock', model: 'mock-model' } })
  return {
    ctx,
    parent,
    adapter,
    stateDir,
    pluginFiber,
    call: async (name, args, callOptions = {}) => {
      const next = (callIds.get(ctx) ?? 0) + 1
      callIds.set(ctx, next)
      return executeToolFixture(ctx, {
        signal: callOptions.signal ?? new AbortController().signal,
        callId: brandString<ToolCallId>(`call-${next}`),
        name,
        arguments: args,
        agent: callOptions.agent ?? parent,
      })
    },
    command: (agent, line) => ctx.commands.execute(agent, line, [], new AbortController().signal),
  }
}

/** Read one model-visible tool schema from an assembly request. */
export function toolSchema(options: GenerateOptions, name: string): ToolSchema | undefined {
  return options.tools?.find(tool => tool.name === name)
}
