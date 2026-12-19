/** Model-facing prompts for swarm members and the optional synthesis round. @module @snnh/dsh-better-swarm/prompt */
import type { ResolvedConfig } from './config.ts'
import type { SwarmMemberRecord } from './board-types.ts'
import type { SpawnSwarmResult, SwarmMemberOutcome } from './spawn-types.ts'

function truncateText(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text
}

function memberTags(member: SwarmMemberRecord): string {
  const tags = [member.preset, member.role, `${member.provider}/${member.model}`]
    .filter((part): part is string => part !== undefined && part.length > 0)
  return tags.length === 0 ? '' : ` [${tags.join(' / ')}]`
}

/**
 * Build the initial task for one member, including roster and collaboration workflow.
 * @param swarmId - board id shared by the swarm.
 * @param roster - complete roster with roles, models, and task excerpts.
 * @param self - roster entry of the member being started.
 * @param task - filled-in task template for this member.
 * @returns the durable user-role task delivered to the child agent.
 */
export function buildMemberPrompt(swarmId: string, roster: readonly SwarmMemberRecord[], self: SwarmMemberRecord, task: string): string {
  const lines: string[] = [
    `[Swarm ${swarmId} · member ${self.index}/${roster.length}]`,
    `You are member "${self.name}" of a parallel swarm working on sibling subtasks${memberTags(self)}. Members share a durable discussion board and may run concurrently.`,
    '',
    'Members:',
    ...roster.map(member => `- ${member.name}${memberTags(member)} — ${member.taskExcerpt}`),
    '',
    'Shared discussion board workflow:',
    '- Call `swarm_board_read` at the start to see what others have already posted.',
    '- Call `swarm_board_post` to share concise findings, questions, requests, blockers, progress, or decisions as you reach them. Broadcast by default; use `to=<member>` for a private post visible only to that member and you, `@<member>` to mention a teammate, `replyTo=<post id>` to reply, and `priority="high"` for urgent items.',
    '- Call `swarm_wait` when you need input before continuing. It waits for posts addressed to you by default, or for a specific member with `from`; it returns early if that member finished or failed.',
    '- Call `swarm_board_read` once more before finishing to fold in anything new. Keep posts short and factual; private posts are not shown in the coordinator digest.',
    '',
    'Task:',
    task,
  ]
  return lines.join('\n')
}

const SYNTHESIS_SYSTEM = [
  'You are the synthesizer of a parallel sub-agent swarm. Merge the member conclusions and the board digest into one structured report with these sections: Key findings / Disagreements / Risks / Decisions / Todos. Attribute each item to the member and model that produced it. Treat the pinned Decisions and Blockers in the board digest as authoritative starting points posted by members; refine, do not invent. Reply in the language of the task template.'
].join('\n')

/** Build the no-tool synthesis request messages. */
export function buildSynthesisRequest(
  requestTemplate: string,
  outcomes: readonly SwarmMemberOutcome[],
  roster: readonly SwarmMemberRecord[],
  boardDigest: string | undefined,
): { system: string; userText: string } {
  const memberLines = outcomes.map((outcome) => {
    const member = roster[outcome.index - 1]
    const label = member === undefined ? '' : ` ${member.name}${memberTags(member)}`
    return outcome.status === 'completed'
      ? `[${outcome.index}/${outcomes.length}]${label} ${outcome.conclusion ?? '(no final text)'}`
      : `[${outcome.index}/${outcomes.length}]${label} FAILED (${outcome.status}${outcome.stopReason === undefined ? '' : `: ${outcome.stopReason}`}): ${outcome.error ?? 'unknown error'}`
  }).join('\n\n')
  const parts: string[] = [
    `Task template:\n${requestTemplate}`,
    `Member conclusions:\n${memberLines}`,
    ...(boardDigest === undefined ? [] : [`Board digest (broadcasts; decisions and blockers pinned):\n${boardDigest}`]),
    'Produce the structured report now.',
  ]
  return { system: SYNTHESIS_SYSTEM, userText: parts.join('\n\n') }
}

/** Bound one member conclusion and mark truncation. */
export function boundConclusion(text: string, limit: number): { text: string; truncated: boolean } {
  if (text.length <= limit) return { text, truncated: false }
  return { text: `${text.slice(0, Math.max(0, limit - 1))}…`, truncated: true }
}

/** System-prompt policy for a root Session whose Swarm mode is enabled. */
export function swarmSystemPrompt(config: ResolvedConfig): string {
  return [
    'Swarm mode is enabled for this session.',
    `You can delegate parallel sibling subtasks with spawn_swarm (up to ${config.maxMembers} members; ${config.maxConcurrentMembers} run concurrently and the rest queue) to reach a conclusion faster than doing every part serially.`,
    'Use a swarm when several independent subtasks can share findings, cross-check each other, or divide a broad search; use a single subagent for one tightly scoped task, and do the work directly when it is simple or needs no parallelism.',
    'Members share a durable discussion board and return final conclusions plus an optional no-tool synthesis report; pass synthesize to merge their results into one structured report.',
  ].join(' ')
}

/** Build the compact roster excerpt for one task. */
export function taskExcerpt(task: string, config: ResolvedConfig): string {
  return truncateText(task.trim().replace(/\s+/g, ' '), config.taskExcerptChars)
}

/** Format one member task/route label for activation `label`. */
export function memberLabel(swarmId: string, index: number, total: number, excerpt: string): string {
  return `Swarm ${swarmId} item ${index}/${total}: ${excerpt}`
}

/** Render the raw conclusions and digest without synthesis (also used in fallback notes). */
export function renderConclusions(result: SpawnSwarmResult): string {
  return result.members.map((member) => {
    const tags = [member.role, `${member.provider}/${member.model}`]
      .filter((part): part is string => part !== undefined && part.length > 0)
      .join(' / ')
    const label = tags.length === 0 ? member.name : `${member.name} (${tags})`
    if (member.status === 'completed') {
      return `[${member.index}/${result.total}] ${label}: ${member.conclusion ?? '(no final text)'}${member.conclusionTruncated === true ? ' [truncated]' : ''}`
    }
    return `[${member.index}/${result.total}] ${label} FAILED (${member.status}${member.stopReason === undefined ? '' : `: ${member.stopReason}`}): ${member.error ?? 'unknown error'}`
  }).join('\n\n')
}
