import { SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES } from './board-types.js';
import { formatBoardPost } from './board-format.js';
import { renderConclusions } from './prompt.js';
export const POST_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        id: { type: 'string', required: true },
        seq: { type: 'integer', required: true },
        ts: { type: 'string', required: true },
        from: { type: 'string', required: true },
        text: { type: 'string', required: true },
        kind: { type: 'string', required: true, enum: [...SWARM_BOARD_KINDS] },
        to: { type: 'string' },
        priority: { type: 'string', required: true, enum: [...SWARM_POST_PRIORITIES] },
        replyTo: { type: 'string' },
    },
};
export const MEMBER_VIEW_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        index: { type: 'integer', required: true },
        name: { type: 'string', required: true },
        preset: { type: 'string' },
        role: { type: 'string' },
        provider: { type: 'string', required: true },
        model: { type: 'string', required: true },
        taskExcerpt: { type: 'string', required: true },
        status: { type: 'string', required: true, enum: [...SWARM_MEMBER_STATUSES] },
        reason: { type: 'string' },
    },
};
export const BOARD_POST_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        id: { type: 'string', required: true },
        seq: { type: 'integer', required: true },
        ts: { type: 'string', required: true },
        truncated: { type: 'boolean', required: true },
    },
};
export const BOARD_READ_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        entries: { type: 'array', required: true, items: POST_SCHEMA },
        priority: { type: 'array', required: true, items: POST_SCHEMA },
        aggregated: { type: 'array', required: true, items: { type: 'string' } },
        members: { type: 'array', required: true, items: MEMBER_VIEW_SCHEMA },
        offset: { type: 'integer', required: true },
        total: { type: 'integer', required: true },
    },
};
export const BOARD_WAIT_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        outcome: { type: 'string', required: true, enum: ['hit', 'timeout', 'terminal'] },
        entries: { type: 'array', required: true, items: POST_SCHEMA },
        offset: { type: 'integer', required: true },
        note: { type: 'string' },
    },
};
export const SWARM_MEMBER_OUTCOME_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        index: { type: 'integer', required: true },
        name: { type: 'string', required: true },
        status: { type: 'string', required: true, enum: ['completed', 'failed', 'aborted'] },
        childId: { type: 'string' },
        role: { type: 'string' },
        provider: { type: 'string', required: true },
        model: { type: 'string', required: true },
        stopReason: { type: 'string' },
        error: { type: 'string' },
        conclusion: { type: 'string' },
        conclusionTruncated: { type: 'boolean' },
    },
};
export const SWARM_SYNTHESIS_OUTCOME_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        status: { type: 'string', required: true, enum: ['completed', 'failed'] },
        report: { type: 'string' },
        truncated: { type: 'boolean' },
        error: { type: 'string' },
        role: { type: 'string' },
        provider: { type: 'string', required: true },
        model: { type: 'string', required: true },
    },
};
export const SPAWN_SWARM_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        swarmId: { type: 'string', required: true },
        total: { type: 'integer', required: true },
        succeeded: { type: 'integer', required: true },
        failed: { type: 'integer', required: true },
        aborted: { type: 'integer', required: true },
        members: { type: 'array', required: true, items: SWARM_MEMBER_OUTCOME_SCHEMA },
        boardDigest: { type: 'string' },
        synthesis: SWARM_SYNTHESIS_OUTCOME_SCHEMA,
    },
};
/** Project one stored member record to the compact tool read view. */
export function toMemberView(member) {
    return {
        index: member.index,
        name: member.name,
        ...(member.preset === undefined ? {} : { preset: member.preset }),
        ...(member.role === undefined ? {} : { role: member.role }),
        provider: member.provider,
        model: member.model,
        taskExcerpt: member.taskExcerpt,
        status: member.status,
        ...(member.reason === undefined ? {} : { reason: member.reason }),
    };
}
/** Render one post confirmation for the member. */
export function renderBoardPost(value, maxPostChars) {
    const suffix = value.truncated ? `; text truncated to ${maxPostChars} characters` : '';
    return [{ type: 'text', text: `posted ${value.id} (offset=${value.seq})${suffix}` }];
}
/** Render a hit/timeout/terminal wait outcome. */
export function renderBoardWait(value) {
    if (value.outcome === 'timeout' || value.outcome === 'terminal') {
        const label = value.outcome === 'timeout' ? '(timeout)' : '(terminal)';
        return [{ type: 'text', text: `${label} ${value.note ?? ''}\n(offset=${value.offset})` }];
    }
    const lines = value.entries.map(formatBoardPost);
    if (value.note !== undefined && value.note.length > 0)
        lines.push(`(${value.note})`);
    return [{ type: 'text', text: `${lines.join('\n')}\n(offset=${value.offset})` }];
}
/** Render the final spawn result with conclusions, digest, and synthesis. */
export function renderSpawnSwarm(value) {
    const lines = [
        `Swarm ${value.swarmId} finished: ${value.total} members, ${value.succeeded} succeeded, ${value.failed} failed, ${value.aborted} aborted.`,
    ];
    if (value.synthesis !== undefined) {
        const route = [value.synthesis.role === undefined ? undefined : value.synthesis.role, `${value.synthesis.provider}/${value.synthesis.model}`]
            .filter((part) => part !== undefined && part.length > 0)
            .join(' -> ');
        lines.push('', '---', `Synthesis (${route})${value.synthesis.status === 'failed' ? ' FAILED' : ''}:`);
        if (value.synthesis.status === 'completed') {
            lines.push(value.synthesis.report ?? '');
            if (value.synthesis.truncated === true)
                lines.push('[truncated at output limit]');
        }
        else {
            lines.push(value.synthesis.error ?? 'unknown error');
        }
    }
    lines.push('', '---', 'Member conclusions', renderConclusions(value));
    if (value.boardDigest !== undefined) {
        lines.push('', '---', 'Board digest', value.boardDigest);
    }
    return [{ type: 'text', text: lines.join('\n') }];
}
/** Compact persisted result metadata used by the Client Swarm tool card. */
export function swarmPresentationMeta(value) {
    const clip = (text, limit) => text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
    return {
        version: 1,
        swarmId: value.swarmId,
        total: value.total,
        succeeded: value.succeeded,
        failed: value.failed,
        aborted: value.aborted,
        members: value.members.map(member => ({
            index: member.index,
            name: member.name,
            status: member.status,
            ...(member.role === undefined ? {} : { role: member.role }),
            provider: member.provider,
            model: member.model,
            ...(member.error === undefined ? {} : { error: clip(member.error, 500) }),
            ...(member.conclusion === undefined ? {} : { conclusion: clip(member.conclusion, 800) }),
            ...(member.conclusionTruncated === undefined ? {} : { conclusionTruncated: member.conclusionTruncated }),
        })),
        ...(value.boardDigest === undefined ? {} : { boardDigest: clip(value.boardDigest, 4000) }),
        ...(value.synthesis === undefined ? {} : {
            synthesis: {
                status: value.synthesis.status,
                ...(value.synthesis.report === undefined ? {} : { report: clip(value.synthesis.report, 4000) }),
                ...(value.synthesis.truncated === undefined ? {} : { truncated: value.synthesis.truncated }),
                ...(value.synthesis.error === undefined ? {} : { error: clip(value.synthesis.error, 500) }),
                ...(value.synthesis.role === undefined ? {} : { role: value.synthesis.role }),
                provider: value.synthesis.provider,
                model: value.synthesis.model,
            },
        }),
    };
}
//# sourceMappingURL=tool-schemas.js.map