/** Optional no-tool synthesis call over the DSH LLM service. @module @snnh/dsh-better-swarm/synthesis */
import type { Context } from '@deepseek-ai/cordis'
import { BlockAssembler } from '@deepseek-ai/dsh-llm'
import { createAssistantMessage, createUserMessage, extractTextContent } from '@deepseek-ai/dsh-llm/message'
import type { GenerateOptions } from '@deepseek-ai/dsh-llm'
import type { RequestMessage, TokenUsage } from '@deepseek-ai/dsh-llm'
import { SwarmError } from './error.ts'
import type { ResolvedRoute } from './routing.ts'
import type { SwarmTokenUsage } from './swarm-types.ts'

declare module '@deepseek-ai/dsh-llm/types' {
  interface LlmRequestPurposeMap {
    'swarm-synthesis': true
  }
}

/** Result of one successful synthesis stream. */
export interface SynthesisReply {
  readonly report: string
  readonly truncated: boolean
  readonly turns: number
  readonly usage: SwarmTokenUsage
}

function addUsage(total: { inputTokens: number; outputTokens: number; totalTokens?: number; cacheReadTokens?: number; cacheWriteTokens?: number; reasoningTokens?: number }, usage: TokenUsage | undefined): void {
  if (usage === undefined) return
  total.inputTokens += usage.inputTokens
  total.outputTokens += usage.outputTokens
  if (usage.totalTokens !== undefined) total.totalTokens = (total.totalTokens ?? 0) + usage.totalTokens
  if (usage.cacheReadTokens !== undefined) total.cacheReadTokens = (total.cacheReadTokens ?? 0) + usage.cacheReadTokens
  if (usage.cacheWriteTokens !== undefined) total.cacheWriteTokens = (total.cacheWriteTokens ?? 0) + usage.cacheWriteTokens
  if (usage.reasoningTokens !== undefined) total.reasoningTokens = (total.reasoningTokens ?? 0) + usage.reasoningTokens
}

const CONTINUE_PROMPT = 'Your previous reply was truncated at the output limit. Continue exactly where you stopped.'

/**
 * Run one no-tool synthesis call, continuing truncated replies up to `maxTurns`.
 * @param ctx - plugin context providing the optional LLM runtime.
 * @param route - concrete synthesis route.
 * @param system - synthesis system prompt.
 * @param userText - member conclusions, task template, and board digest.
 * @param signal - cancellation.
 * @param maxChars - maximum characters kept from the report.
 * @param maxTurns - maximum model calls when replies hit the output limit; defaults to 1.
 * @returns report text and whether the model stopped at its output limit.
 */
export async function runSynthesis(
  ctx: Context,
  route: ResolvedRoute,
  system: string,
  userText: string,
  signal: AbortSignal,
  maxChars: number,
  maxTurns = 1,
): Promise<SynthesisReply> {
  const llm = ctx.get('llm')
  if (llm === undefined) {
    throw new SwarmError('SWARM_SYNTHESIS_FAILED', 'swarm synthesis requires the LLM service')
  }
  const messages: RequestMessage[] = [createUserMessage({ content: [{ type: 'text', text: userText }], source: { kind: 'user' } })]
  let report = ''
  let turns = 0
  let truncatedByLimit = false
  const usage: SwarmTokenUsage = { inputTokens: 0, outputTokens: 0 }
  const limit = Math.max(1, Math.min(1000, Math.floor(maxTurns)))
  for (let turn = 0; turn < limit; turn += 1) {
    turns += 1
    const options: GenerateOptions = {
      provider: route.provider,
      model: route.model,
      ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }),
      system,
      messages,
      signal,
      purpose: 'swarm-synthesis',
    }
    const assembler = new BlockAssembler()
    try {
      for await (const chunk of llm.stream(options)) {
        assembler.push(chunk)
      }
    } catch (error) {
      if (signal.aborted) signal.throwIfAborted()
      const detail = error instanceof Error ? error.message : String(error)
      throw new SwarmError('SWARM_SYNTHESIS_FAILED', `swarm synthesis failed: ${detail}`, { cause: error })
    }
    const finish = assembler.finish
    if (finish.kind === 'error') {
      throw new SwarmError('SWARM_SYNTHESIS_FAILED', `swarm synthesis failed (${finish.failure.code}): ${finish.failure.message}`)
    }
    if (finish.kind === 'aborted') {
      signal.throwIfAborted()
      throw new SwarmError('SWARM_SYNTHESIS_FAILED', `swarm synthesis aborted (${finish.failure.code}): ${finish.failure.message}`)
    }
    addUsage(usage, assembler.usage)
    const text = extractTextContent(assembler.blocks())
    report += text
    if (finish.kind !== 'max-tokens') {
      truncatedByLimit = false
      break
    }
    truncatedByLimit = true
    if (turn + 1 >= limit) break
    messages.push(createAssistantMessage({
      content: [{ type: 'text', text }],
      source: { provider: route.provider, model: route.model },
    }))
    messages.push(createUserMessage({ content: [{ type: 'text', text: CONTINUE_PROMPT }], source: { kind: 'user' } }))
  }
  const trimmedReport = report.trim()
  if (trimmedReport.length === 0) {
    throw new SwarmError('SWARM_SYNTHESIS_FAILED', 'swarm synthesis returned no visible text')
  }
  const capped = trimmedReport.length > maxChars
  return {
    report: capped ? `${trimmedReport.slice(0, Math.max(0, maxChars - 1))}…` : trimmedReport,
    truncated: truncatedByLimit || capped,
    turns,
    usage,
  }
}
