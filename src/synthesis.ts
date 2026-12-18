/** Optional no-tool synthesis call over the DSH LLM service. @module @snnh/dsh-better-swarm/synthesis */
import type { Context } from '@deepseek-ai/cordis'
import { BlockAssembler } from '@deepseek-ai/dsh-llm'
import { extractTextContent } from '@deepseek-ai/dsh-llm/message'
import type { GenerateOptions } from '@deepseek-ai/dsh-llm'
import { SwarmError } from './error.ts'
import type { ResolvedRoute } from './routing.ts'

declare module '@deepseek-ai/dsh-llm/types' {
  interface LlmRequestPurposeMap {
    'swarm-synthesis': true
  }
}

/** Result of one successful synthesis stream. */
export interface SynthesisReply {
  readonly report: string
  readonly truncated: boolean
}

/**
 * Run one no-tool synthesis call and collect its visible text.
 * @param ctx - plugin context providing the optional LLM runtime.
 * @param route - concrete synthesis route.
 * @param system - synthesis system prompt.
 * @param userText - member conclusions, task template, and board digest.
 * @param signal - cancellation.
 * @param maxChars - maximum characters kept from the report.
 * @returns report text and whether the model stopped at its output limit.
 */
export async function runSynthesis(
  ctx: Context,
  route: ResolvedRoute,
  system: string,
  userText: string,
  signal: AbortSignal,
  maxChars: number,
): Promise<SynthesisReply> {
  const llm = ctx.get('llm')
  if (llm === undefined) {
    throw new SwarmError('SWARM_SYNTHESIS_FAILED', 'swarm synthesis requires the LLM service')
  }
  const options: GenerateOptions = {
    provider: route.provider,
    model: route.model,
    ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }),
    system,
    messages: [{ role: 'user', content: [{ type: 'text', text: userText }] }],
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
  const report = extractTextContent(assembler.blocks(), { trim: true })
  if (report.length === 0) {
    throw new SwarmError('SWARM_SYNTHESIS_FAILED', 'swarm synthesis returned no visible text')
  }
  const capped = report.length > maxChars
  return { report: capped ? `${report.slice(0, Math.max(0, maxChars - 1))}…` : report, truncated: finish.kind === 'max-tokens' || capped }
}
