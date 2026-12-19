function recordOf(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : undefined;
}
function optionalString(record, key) {
    const value = record[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
}
/**
 * Parse raw spawn_swarm tool arguments; returns undefined while incomplete or malformed.
 * @param raw - raw JSON call arguments.
 * @returns normalized template and items when valid.
 */
export function parseSwarmArgs(raw) {
    if (raw === undefined || raw.length === 0)
        return undefined;
    let value;
    try {
        value = JSON.parse(raw);
    }
    catch (_incompleteArgs) {
        // Streaming can expose a truncated JSON prefix; callers show the preparing/running summary.
        return undefined;
    }
    const record = recordOf(value);
    if (record === undefined || typeof record.prompt_template !== 'string' || !Array.isArray(record.items))
        return undefined;
    const items = [];
    for (const rawItem of record.items) {
        if (typeof rawItem === 'string') {
            items.push({ task: rawItem });
            continue;
        }
        const item = recordOf(rawItem);
        if (item === undefined || typeof item.task !== 'string')
            return undefined;
        const name = optionalString(item, 'name');
        const role = optionalString(item, 'role');
        const agentPreset = optionalString(item, 'agent_preset');
        const provider = optionalString(item, 'provider');
        const model = optionalString(item, 'model');
        items.push({
            task: item.task,
            ...(name === undefined ? {} : { name }),
            ...(role === undefined ? {} : { role }),
            ...(agentPreset === undefined ? {} : { agentPreset }),
            ...(provider === undefined ? {} : { provider }),
            ...(model === undefined ? {} : { model }),
        });
    }
    return { template: record.prompt_template, items };
}
function parseMember(value) {
    const record = recordOf(value);
    if (record === undefined)
        return undefined;
    if (typeof record.index !== 'number' || typeof record.name !== 'string')
        return undefined;
    if (record.status !== 'completed' && record.status !== 'failed' && record.status !== 'aborted')
        return undefined;
    if (typeof record.provider !== 'string' || typeof record.model !== 'string')
        return undefined;
    const role = optionalString(record, 'role');
    const error = optionalString(record, 'error');
    const conclusion = optionalString(record, 'conclusion');
    const conclusionTruncated = record.conclusionTruncated === true;
    const turns = typeof record.turns === 'number' ? record.turns : undefined;
    const toolsUsed = typeof record.toolsUsed === 'number' ? record.toolsUsed : undefined;
    return {
        index: record.index,
        name: record.name,
        status: record.status,
        ...(role === undefined ? {} : { role }),
        provider: record.provider,
        model: record.model,
        ...(error === undefined ? {} : { error }),
        ...(conclusion === undefined ? {} : { conclusion }),
        ...(conclusionTruncated ? { conclusionTruncated: true } : {}),
        ...(turns === undefined ? {} : { turns }),
        ...(toolsUsed === undefined ? {} : { toolsUsed }),
    };
}
function parseSynthesis(value) {
    const record = recordOf(value);
    if (record === undefined)
        return undefined;
    if (record.status !== 'completed' && record.status !== 'failed')
        return undefined;
    if (typeof record.provider !== 'string' || typeof record.model !== 'string')
        return undefined;
    const report = optionalString(record, 'report');
    const error = optionalString(record, 'error');
    const role = optionalString(record, 'role');
    const turns = typeof record.turns === 'number' ? record.turns : undefined;
    const rawUsage = recordOf(record.usage);
    const usage = rawUsage !== undefined && typeof rawUsage.inputTokens === 'number' && typeof rawUsage.outputTokens === 'number'
        ? { inputTokens: rawUsage.inputTokens, outputTokens: rawUsage.outputTokens }
        : undefined;
    return {
        status: record.status,
        ...(report === undefined ? {} : { report }),
        ...(record.truncated === true ? { truncated: true } : {}),
        ...(error === undefined ? {} : { error }),
        ...(role === undefined ? {} : { role }),
        provider: record.provider,
        model: record.model,
        ...(turns === undefined ? {} : { turns }),
        ...(usage === undefined ? {} : { usage }),
    };
}
/**
 * Parse persisted spawn_swarm result metadata; malformed metadata falls back to generic output.
 * @param meta - unvalidated tool-result metadata.
 * @returns normalized result metadata when valid.
 */
export function parseSwarmMeta(meta) {
    const record = recordOf(meta);
    if (record === undefined || record.version !== 1 || typeof record.swarmId !== 'string')
        return undefined;
    if (typeof record.total !== 'number' || typeof record.succeeded !== 'number' || typeof record.failed !== 'number' || typeof record.aborted !== 'number')
        return undefined;
    if (!Array.isArray(record.members))
        return undefined;
    const members = [];
    for (const rawMember of record.members) {
        const member = parseMember(rawMember);
        if (member === undefined)
            return undefined;
        members.push(member);
    }
    const boardDigest = optionalString(record, 'boardDigest');
    const synthesis = record.synthesis === undefined ? undefined : parseSynthesis(record.synthesis);
    if (record.synthesis !== undefined && synthesis === undefined)
        return undefined;
    return {
        swarmId: record.swarmId,
        total: record.total,
        succeeded: record.succeeded,
        failed: record.failed,
        aborted: record.aborted,
        members,
        ...(boardDigest === undefined ? {} : { boardDigest }),
        ...(synthesis === undefined ? {} : { synthesis }),
    };
}
/**
 * Whether persisted result metadata marks a settled call as stopped.
 * @param meta - unvalidated tool-result metadata.
 * @returns true when metadata carries a boolean `stopped: true` flag.
 */
export function isStoppedMeta(meta) {
    return typeof meta === 'object' && meta !== null && !Array.isArray(meta)
        && meta.stopped === true;
}
/**
 * Flatten a settled tool result's content blocks to display text: text blocks
 * verbatim and other blocks as pretty JSON. Empty failure content falls back
 * to the structured error's `name: code` line.
 * @param block - a running or settled tool call block.
 * @returns flattened text, or null when the block is unsettled or has no content.
 */
export function resultText(block) {
    if (!('kind' in block))
        return null;
    const parts = [];
    for (const item of block.content) {
        parts.push(item.type === 'text' ? item.text : JSON.stringify(item, null, 2));
    }
    if (parts.length === 0 && block.error !== undefined)
        parts.push(`${block.error.name}: ${block.error.code}`);
    const text = parts.reduce((joined, part, index) => joined + (index === 0 || joined.endsWith('\n') ? '' : '\n') + part, '');
    return text.length > 0 ? text : null;
}
/**
 * Return the first line of a display string.
 * @param text - display text.
 * @returns text up to the first newline.
 */
export function firstLine(text) {
    const newline = text.indexOf('\n');
    return newline === -1 ? text : text.slice(0, newline);
}
//# sourceMappingURL=card-model.js.map