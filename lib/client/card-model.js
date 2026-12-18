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
    return {
        status: record.status,
        ...(report === undefined ? {} : { report }),
        ...(record.truncated === true ? { truncated: true } : {}),
        ...(error === undefined ? {} : { error }),
        ...(role === undefined ? {} : { role }),
        provider: record.provider,
        model: record.model,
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
//# sourceMappingURL=card-model.js.map