import { SWARM_BOARD_KINDS, SWARM_MEMBER_STATUSES, SWARM_POST_PRIORITIES } from './board-types.js';
import { formatBoardWait } from './board-format.js';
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
        delivered: { type: 'boolean' },
        deliveryError: { type: 'string' },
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
        turns: { type: 'integer' },
        toolsUsed: { type: 'integer' },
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
        turns: { type: 'integer' },
        usage: {
            type: 'object',
            additionalProperties: false,
            properties: {
                inputTokens: { type: 'integer', required: true },
                outputTokens: { type: 'integer', required: true },
                totalTokens: { type: 'integer' },
                cacheReadTokens: { type: 'integer' },
                cacheWriteTokens: { type: 'integer' },
                reasoningTokens: { type: 'integer' },
            },
        },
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
    const direct = value.delivered === true ? '; delivered directly' : value.deliveryError === undefined ? '' : `; direct delivery failed: ${value.deliveryError}`;
    return [{ type: 'text', text: `posted ${value.id} (offset=${value.seq})${suffix}${direct}` }];
}
/** Render a hit/timeout/terminal wait outcome. */
export function renderBoardWait(value) {
    return [{ type: 'text', text: formatBoardWait(value) }];
}
function clipText(text, limit) {
    if (limit <= 0)
        return '';
    if (text.length <= limit)
        return text;
    return `${text.slice(0, limit - 1)}…`;
}
function renderSpawnSwarmText(value) {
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
    return lines.join('\n');
}
function fitRenderedText(slots, render, maxChars) {
    for (;;) {
        const excess = render() - maxChars;
        if (excess <= 0)
            return;
        let largest = -1;
        let largestLength = 0;
        for (const [index, slot] of slots.entries()) {
            const length = slot.length();
            if (length > largestLength) {
                largest = index;
                largestLength = length;
            }
        }
        if (largest < 0 || largestLength === 0)
            return;
        if (largestLength <= 1)
            return;
        const slot = slots[largest];
        const keep = Math.max(1, largestLength - excess);
        slot.set(keep);
        if (slot.length() >= largestLength)
            return;
    }
}
/**
 * Bound one spawn result so its rendered output and flexible text fields fit the configured character budget.
 * @param value - canonical spawn result before bounding.
 * @param maxOutputChars - maximum characters in the rendered result.
 * @returns the result with oversized conclusions, digest, synthesis, and errors clipped and marked.
 */
export function boundSpawnResult(value, maxOutputChars) {
    let members = value.members.map(member => ({ ...member }));
    let boardDigest = value.boardDigest;
    let synthesis = value.synthesis === undefined ? undefined : { ...value.synthesis };
    const snapshot = () => ({
        ...value,
        members,
        ...(boardDigest === undefined ? {} : { boardDigest }),
        ...(synthesis === undefined ? {} : { synthesis }),
    });
    const slots = [];
    for (const [index, member] of members.entries()) {
        if (member.conclusion !== undefined) {
            slots.push({
                length: () => members[index]?.conclusion?.length ?? 0,
                set: (limit) => {
                    const current = members[index];
                    const text = current.conclusion ?? '';
                    if (limit >= text.length)
                        return;
                    members[index] = { ...current, conclusion: clipText(text, limit), conclusionTruncated: true };
                },
            });
        }
        if (member.error !== undefined) {
            slots.push({
                length: () => members[index]?.error?.length ?? 0,
                set: (limit) => {
                    const current = members[index];
                    const text = current.error ?? '';
                    if (limit >= text.length)
                        return;
                    members[index] = { ...current, error: clipText(text, limit) };
                },
            });
        }
    }
    if (synthesis?.report !== undefined) {
        slots.push({
            length: () => synthesis?.report?.length ?? 0,
            set: (limit) => {
                if (synthesis === undefined || synthesis.report === undefined)
                    return;
                if (limit >= synthesis.report.length)
                    return;
                synthesis = { ...synthesis, report: clipText(synthesis.report, limit), truncated: true };
            },
        });
    }
    if (synthesis?.error !== undefined) {
        slots.push({
            length: () => synthesis?.error?.length ?? 0,
            set: (limit) => {
                if (synthesis === undefined || synthesis.error === undefined)
                    return;
                if (limit >= synthesis.error.length)
                    return;
                synthesis = { ...synthesis, error: clipText(synthesis.error, limit) };
            },
        });
    }
    if (boardDigest !== undefined) {
        slots.push({
            length: () => boardDigest?.length ?? 0,
            set: (limit) => {
                if (boardDigest === undefined)
                    return;
                if (limit >= boardDigest.length)
                    return;
                boardDigest = clipText(boardDigest, limit);
            },
        });
    }
    fitRenderedText(slots, () => renderSpawnSwarmText(snapshot()).length, maxOutputChars);
    return snapshot();
}
/** Render the final spawn result with conclusions, digest, and synthesis within the configured output budget. */
export function renderSpawnSwarm(value, maxOutputChars) {
    const bounded = boundSpawnResult(value, maxOutputChars);
    return [{ type: 'text', text: clipText(renderSpawnSwarmText(bounded), maxOutputChars) }];
}
/** Compact persisted result metadata used by the Client Swarm tool card within the output budget. */
export function swarmPresentationMeta(value, maxOutputChars) {
    const clip = (text, limit) => clipText(text, limit);
    const meta = {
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
            ...(member.error === undefined ? {} : { error: clip(member.error, maxOutputChars) }),
            ...(member.conclusion === undefined ? {} : { conclusion: clip(member.conclusion, maxOutputChars) }),
            ...(member.conclusionTruncated === undefined ? {} : { conclusionTruncated: member.conclusionTruncated }),
            ...(member.turns === undefined ? {} : { turns: member.turns }),
            ...(member.toolsUsed === undefined ? {} : { toolsUsed: member.toolsUsed }),
        })),
        ...(value.boardDigest === undefined ? {} : { boardDigest: clip(value.boardDigest, maxOutputChars) }),
        ...(value.synthesis === undefined ? {} : {
            synthesis: {
                status: value.synthesis.status,
                ...(value.synthesis.report === undefined ? {} : { report: clip(value.synthesis.report, maxOutputChars) }),
                ...(value.synthesis.truncated === undefined ? {} : { truncated: value.synthesis.truncated }),
                ...(value.synthesis.error === undefined ? {} : { error: clip(value.synthesis.error, maxOutputChars) }),
                ...(value.synthesis.role === undefined ? {} : { role: value.synthesis.role }),
                provider: value.synthesis.provider,
                model: value.synthesis.model,
                ...(value.synthesis.turns === undefined ? {} : { turns: value.synthesis.turns }),
                ...(value.synthesis.usage === undefined ? {} : { usage: value.synthesis.usage }),
            },
        }),
    };
    const slots = [];
    for (const [index, member] of meta.members.entries()) {
        if (member.error !== undefined) {
            slots.push({
                length: () => meta.members[index]?.error?.length ?? 0,
                set: (limit) => {
                    const current = meta.members[index];
                    if (current.error === undefined || limit >= current.error.length)
                        return;
                    meta.members[index] = { ...current, error: clip(current.error, limit) };
                },
            });
        }
        if (member.conclusion !== undefined) {
            slots.push({
                length: () => meta.members[index]?.conclusion?.length ?? 0,
                set: (limit) => {
                    const current = meta.members[index];
                    if (current.conclusion === undefined || limit >= current.conclusion.length)
                        return;
                    meta.members[index] = { ...current, conclusion: clip(current.conclusion, limit) };
                },
            });
        }
    }
    if (meta.boardDigest !== undefined) {
        slots.push({
            length: () => meta.boardDigest?.length ?? 0,
            set: (limit) => {
                if (meta.boardDigest === undefined || limit >= meta.boardDigest.length)
                    return;
                meta.boardDigest = clip(meta.boardDigest, limit);
            },
        });
    }
    if (meta.synthesis?.report !== undefined) {
        slots.push({
            length: () => meta.synthesis?.report?.length ?? 0,
            set: (limit) => {
                const current = meta.synthesis;
                if (current?.report === undefined || limit >= current.report.length)
                    return;
                meta.synthesis = { ...current, report: clip(current.report, limit) };
            },
        });
    }
    if (meta.synthesis?.error !== undefined) {
        slots.push({
            length: () => meta.synthesis?.error?.length ?? 0,
            set: (limit) => {
                const current = meta.synthesis;
                if (current?.error === undefined || limit >= current.error.length)
                    return;
                meta.synthesis = { ...current, error: clip(current.error, limit) };
            },
        });
    }
    const totalText = () => {
        let sum = 0;
        for (const member of meta.members)
            sum += (member.error?.length ?? 0) + (member.conclusion?.length ?? 0);
        sum += meta.boardDigest?.length ?? 0;
        sum += meta.synthesis?.report?.length ?? 0;
        sum += meta.synthesis?.error?.length ?? 0;
        return sum;
    };
    fitRenderedText(slots, totalText, maxOutputChars);
    return meta;
}
//# sourceMappingURL=tool-schemas.js.map