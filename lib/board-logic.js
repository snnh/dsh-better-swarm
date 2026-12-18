import { mentionsMember } from './board-format.js';
function truncateText(text, limit) {
    return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text;
}
function isVisibleTo(post, viewer) {
    if (viewer === undefined || post.to === undefined)
        return true;
    return post.to === viewer || post.from === viewer;
}
function isMentionFor(post, viewer) {
    return viewer !== undefined && post.from !== viewer && post.to === undefined && mentionsMember(post.text, viewer);
}
function isPriorityFor(post, viewer) {
    if (viewer === undefined)
        return false;
    return (post.to === viewer && post.from !== viewer) || isMentionFor(post, viewer);
}
function aggregateBroadcast(entries, config) {
    const groups = new Map();
    for (const entry of entries) {
        const key = `${entry.from} · ${entry.kind}`;
        const summary = truncateText(entry.text.replace(/\s+/g, ' '), config.digestEntryChars);
        const group = groups.get(key);
        if (group === undefined) {
            groups.set(key, { count: 1, first: summary, last: summary });
        }
        else {
            group.count += 1;
            group.last = summary;
        }
    }
    const lines = [];
    let bytes = 0;
    let emitted = 0;
    for (const [key, group] of groups) {
        const line = group.count > 1
            ? `${key} ×${group.count} (first: "${group.first}" last: "${group.last}")`
            : `${key}: "${group.first}"`;
        const lineBytes = Buffer.byteLength(line, 'utf8') + 1;
        if (bytes + lineBytes > config.boardAggregateBytes && lines.length > 0) {
            lines.push(`…(${groups.size - emitted} more groups)`);
            break;
        }
        bytes += lineBytes;
        lines.push(line);
        emitted += 1;
    }
    return lines;
}
/**
 * Derive the visible board window from one durable record.
 * @param record - durable board state.
 * @param options - viewer, filters, and incremental offset.
 * @param config - resolved board limits.
 * @returns visible entries, priority entries, aggregated old broadcasts, roster, and offsets.
 */
export function readBoardState(record, options, config) {
    const total = record.posts.length;
    const since = options.since !== undefined && Number.isInteger(options.since) && options.since > 0
        ? Math.min(options.since, total)
        : 0;
    const viewer = options.viewer;
    const filtered = record.posts.slice(since).filter((post) => {
        if (!isVisibleTo(post, viewer))
            return false;
        if (options.kind !== undefined && post.kind !== options.kind)
            return false;
        if (options.from !== undefined && post.from !== options.from)
            return false;
        if (options.to !== undefined && post.to !== options.to)
            return false;
        if (options.mine === true && viewer !== undefined && post.from !== viewer && post.to !== viewer)
            return false;
        return true;
    });
    let entries = filtered;
    let priority = [];
    let aggregated = [];
    if (filtered.length > config.boardAggregateThreshold) {
        const oldSegment = filtered.slice(0, filtered.length - config.boardRecentPosts);
        entries = filtered.slice(filtered.length - config.boardRecentPosts);
        priority = config.boardPriorityPosts === 0
            ? []
            : oldSegment.filter(post => isPriorityFor(post, viewer)).slice(-config.boardPriorityPosts);
        aggregated = aggregateBroadcast(oldSegment.filter(post => post.to === undefined && !isMentionFor(post, viewer)), config);
    }
    let bytes = Buffer.byteLength(entries.map(entry => JSON.stringify(entry)).join('\n'), 'utf8');
    while (entries.length > 1 && bytes > config.boardMaxBytes) {
        const dropped = entries[0];
        entries = entries.slice(1);
        bytes -= Buffer.byteLength(JSON.stringify(dropped), 'utf8') + 1;
    }
    return {
        entries,
        priority,
        aggregated,
        members: record.members,
        offset: record.posts.at(-1)?.seq ?? 0,
        total,
    };
}
/**
 * Build the broadcast-only board digest delivered to the orchestrator. Private posts are omitted.
 * @param record - durable board state.
 * @param config - resolved digest limits.
 * @returns the digest, or undefined when the board has no broadcast posts.
 */
export function digestBoardState(record, config) {
    const broadcasts = record.posts.filter(post => post.to === undefined);
    if (broadcasts.length === 0)
        return undefined;
    const byKind = new Map();
    const byMember = new Map();
    for (const post of broadcasts) {
        byKind.set(post.kind, (byKind.get(post.kind) ?? 0) + 1);
        byMember.set(post.from, (byMember.get(post.from) ?? 0) + 1);
    }
    const kindCounts = [...byKind.entries()].map(([kind, count]) => `${kind}=${count}`).join(', ');
    const memberCounts = [...byMember.entries()].map(([from, count]) => `${from}=${count}`).join(', ');
    const sections = [`Board: ${record.id} (${broadcasts.length} broadcast posts; by kind: ${kindCounts}; member posts: ${memberCounts})`];
    const pinned = (kind, title) => {
        if (config.boardDigestPinned === 0)
            return;
        const list = broadcasts.filter(post => post.kind === kind).slice(-config.boardDigestPinned);
        if (list.length === 0)
            return;
        sections.push(`${title}:\n${list.map(post => `- [${post.from}] ${truncateText(post.text, config.digestEntryChars)}`).join('\n')}`);
    };
    pinned('decision', 'Decisions');
    pinned('blocker', 'Blockers');
    if (config.boardDigestTail > 0) {
        const tail = broadcasts.slice(-config.boardDigestTail);
        if (tail.length > 0) {
            sections.push(`Last broadcasts:\n${tail.map(post => `- [${post.from}] ${truncateText(post.text, config.digestEntryChars)}`).join('\n')}`);
        }
    }
    return sections.join('\n');
}
/**
 * Select raw posts after an offset that wake one waiting member.
 * @param record - durable board state.
 * @param options - viewer and wait selector.
 * @returns matching posts from other members; terminal state is checked by the caller.
 */
export function findWaitHits(record, options) {
    const since = options.since !== undefined && Number.isInteger(options.since) && options.since > 0
        ? Math.min(options.since, record.posts.length)
        : 0;
    const mode = options.from !== undefined ? 'from' : options.any === true ? 'any' : 'toMe';
    return record.posts.filter((post) => {
        if (post.seq <= since)
            return false;
        if (post.from === options.viewer)
            return false;
        if (!isVisibleTo(post, options.viewer))
            return false;
        if (mode === 'from')
            return post.from === options.from;
        if (mode === 'any')
            return true;
        return post.to === options.viewer || isMentionFor(post, options.viewer);
    });
}
//# sourceMappingURL=board-logic.js.map