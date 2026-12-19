import { SwarmError } from './error.js';
import { boundWaitResult, digestBoardState, findWaitHits, readBoardState, selectWaitHits } from './board-logic.js';
import { HarnessError } from '@deepseek-ai/dsh-error';
import { DomainError } from '@deepseek-ai/dsh-storage-domain';
import { ToolArgsError } from '@deepseek-ai/dsh-tools';
function truncateText(text, limit) {
    return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text;
}
function nextAuditEntry(audit, kind, event, member, reason, at) {
    const entries = audit ?? [];
    const seq = entries.length + 1;
    return {
        id: `a_${seq}`,
        seq,
        ts: new Date(at).toISOString(),
        kind,
        event,
        ...(member === undefined ? {} : { member }),
        ...(reason === undefined ? {} : { reason }),
    };
}
function classifyBoardError(error, action) {
    if (error instanceof HarnessError)
        return error;
    const detail = error instanceof Error ? error.message : String(error);
    if (error instanceof Error && error.name === 'StorageError') {
        const code = Reflect.get(error, 'code');
        if (code === 'unknown-state') {
            return new SwarmError('SWARM_BOARD_QUARANTINED', `swarm: board storage is quarantined after an unknown backend state while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error });
        }
        if (code === 'closed') {
            return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: board storage is closed while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error });
        }
    }
    if (error instanceof DomainError) {
        if (error.code === 'closed') {
            return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: board domain is closed while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error });
        }
        if (error.code === 'missing-key' && action === 'write') {
            return new SwarmError('SWARM_BOARD_NOT_FOUND', `swarm board is not available: ${detail}`, { cause: error });
        }
        if (error.code === 'invalid-record' || error.code === 'facet-unsupported') {
            return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: board storage is unavailable while ${action === 'read' ? 'reading' : 'persisting'} the discussion board: ${detail}`, { cause: error });
        }
    }
    if (action === 'write') {
        return new SwarmError('SWARM_BOARD_WRITE_FAILED', `swarm: could not persist the discussion board: ${detail}`, { cause: error });
    }
    return new SwarmError('SWARM_BOARD_UNAVAILABLE', `swarm: could not read the discussion board: ${detail}`, { cause: error });
}
/** Durable board operations with an in-process change notification for waits. */
export class SwarmBoardService {
    config;
    observer;
    boards;
    waiters = new Set();
    /**
     * @param domain - open board storage domain.
     * @param config - resolved board limits.
     */
    constructor(domain, config, observer) {
        this.config = config;
        this.observer = observer;
        this.boards = domain.table('boards');
    }
    async write(operation) {
        try {
            return await operation();
        }
        catch (error) {
            throw classifyBoardError(error, 'write');
        }
    }
    notify() {
        for (const listener of [...this.waiters])
            listener();
    }
    /** Persist a new board before any member starts. */
    async createBoard(record) {
        const roster = nextAuditEntry(record.audit, 'roster', 'roster', undefined, undefined, record.createdAt);
        const stored = { ...record, audit: [...(record.audit ?? []), roster] };
        await this.write(() => this.boards.put(record.id, stored));
        return stored;
    }
    /** Read one board, or undefined when it is not stored. */
    getBoard(id) {
        try {
            return this.boards.get(id);
        }
        catch (error) {
            throw classifyBoardError(error, 'read');
        }
    }
    /** Read one board or fail with `SWARM_BOARD_NOT_FOUND`. */
    requireBoard(id) {
        const board = this.getBoard(id);
        if (board === undefined) {
            throw new SwarmError('SWARM_BOARD_NOT_FOUND', `swarm board "${id}" is not available`);
        }
        return board;
    }
    /** Append one validated member post. */
    async appendPost(swarmId, from, input) {
        let receipt;
        let appended;
        await this.write(() => this.boards.update(swarmId, (current) => {
            if (!current.members.some(member => member.name === from)) {
                throw new ToolArgsError([`swarm member "${from}" is not on board "${swarmId}"`]);
            }
            const truncated = input.text.length > this.config.maxPostChars;
            const seq = current.posts.length + 1;
            const ts = new Date().toISOString();
            const post = {
                id: `p_${seq}`,
                seq,
                ts,
                from,
                text: truncated ? truncateText(input.text, this.config.maxPostChars) : input.text,
                kind: input.kind,
                priority: input.priority,
                ...(input.to === undefined ? {} : { to: input.to }),
                ...(input.replyTo === undefined ? {} : { replyTo: input.replyTo }),
            };
            appended = post;
            receipt = { id: post.id, seq, ts, truncated, post };
            return { ...current, posts: [...current.posts, post] };
        }));
        if (receipt === undefined || appended === undefined) {
            throw new SwarmError('SWARM_BOARD_WRITE_FAILED', `swarm: board "${swarmId}" update produced no receipt`);
        }
        this.notify();
        this.observer?.postAdded?.(swarmId, appended);
        return receipt;
    }
    /** Mark a queued member started. */
    async markMemberStarted(swarmId, name, at) {
        let changed = false;
        let audit;
        await this.write(() => this.boards.update(swarmId, (current) => {
            const members = current.members.map((member) => {
                if (member.name !== name)
                    return member;
                changed = true;
                return { ...member, status: 'started', startedAt: at };
            });
            if (!changed)
                return current;
            audit = nextAuditEntry(current.audit, 'lifecycle', 'started', name, undefined, at);
            return { ...current, members, audit: [...(current.audit ?? []), audit] };
        }));
        if (changed) {
            this.notify();
            this.observer?.memberStarted?.(swarmId, name, at);
            if (audit !== undefined)
                this.observer?.auditAdded?.(swarmId, audit);
        }
    }
    /** Mark a running member terminal. */
    async markMemberEnded(swarmId, name, status, at, reason, progress) {
        let changed = false;
        let audit;
        const storedReason = reason === undefined || reason.length === 0 ? undefined : truncateText(reason, this.config.maxPostChars);
        await this.write(() => this.boards.update(swarmId, (current) => {
            const members = current.members.map((member) => {
                if (member.name !== name)
                    return member;
                changed = true;
                const { reason: _previousReason, ...withoutReason } = member;
                return {
                    ...withoutReason,
                    status,
                    endedAt: at,
                    ...(storedReason === undefined ? {} : { reason: storedReason }),
                    ...(progress?.turns === undefined ? {} : { turns: progress.turns }),
                    ...(progress?.toolsUsed === undefined ? {} : { toolsUsed: progress.toolsUsed }),
                };
            });
            if (!changed)
                return current;
            audit = nextAuditEntry(current.audit, 'lifecycle', status, name, storedReason, at);
            return { ...current, members, audit: [...(current.audit ?? []), audit] };
        }));
        if (changed) {
            this.notify();
            this.observer?.memberEnded?.(swarmId, name, status, at, storedReason, progress);
            if (audit !== undefined)
                this.observer?.auditAdded?.(swarmId, audit);
        }
    }
    /** Persist monotonic per-member progress (model steps and tools used). */
    async updateMemberProgress(swarmId, name, progress, at) {
        let changed = false;
        let next;
        await this.write(() => this.boards.update(swarmId, (current) => {
            const members = current.members.map((member) => {
                if (member.name !== name)
                    return member;
                const turns = Math.max(member.turns ?? 0, progress.turns);
                const toolsUsed = Math.max(member.toolsUsed ?? 0, progress.toolsUsed);
                if (turns === member.turns && toolsUsed === member.toolsUsed)
                    return member;
                changed = true;
                next = { turns, toolsUsed };
                return { ...member, turns, toolsUsed };
            });
            return changed ? { ...current, members } : current;
        }));
        if (changed && next !== undefined)
            this.observer?.memberProgress?.(swarmId, name, next.turns, next.toolsUsed, at);
    }
    /** Mark every still-queued member aborted so waiters observe a terminal roster. */
    async abortQueuedMembers(swarmId, at, reason) {
        let changed = false;
        const names = [];
        const audits = [];
        const storedReason = truncateText(reason, this.config.maxPostChars);
        await this.write(() => this.boards.update(swarmId, (current) => {
            let audit = current.audit ?? [];
            const members = current.members.map((member) => {
                if (member.status !== 'queued')
                    return member;
                changed = true;
                names.push(member.name);
                const entry = nextAuditEntry(audit, 'lifecycle', 'aborted', member.name, storedReason, at);
                audit = [...audit, entry];
                audits.push(entry);
                return { ...member, status: 'aborted', endedAt: at, reason: storedReason };
            });
            return changed ? { ...current, members, audit } : current;
        }));
        if (changed) {
            this.notify();
            this.observer?.queuedAborted?.(swarmId, names, at, storedReason);
            for (const entry of audits)
                this.observer?.auditAdded?.(swarmId, entry);
        }
    }
    /** Read the current visible board for one viewer or for the orchestrator digest. */
    read(swarmId, options = {}) {
        return readBoardState(this.requireBoard(swarmId), options, this.config);
    }
    /** Build the broadcast-only digest returned with the spawn result. */
    digest(swarmId) {
        return digestBoardState(this.requireBoard(swarmId), this.config);
    }
    /** Wait for the next board mutation, timeout, or cancellation. */
    waitForChange(signal, timeoutMs) {
        if (signal.aborted)
            return Promise.resolve('aborted');
        return new Promise((resolve) => {
            let settled = false;
            const cleanup = () => {
                clearTimeout(timer);
                this.waiters.delete(onChange);
                signal.removeEventListener('abort', onAbort);
            };
            const finish = (outcome) => {
                if (settled)
                    return;
                settled = true;
                cleanup();
                resolve(outcome);
            };
            const onChange = () => finish('changed');
            const onAbort = () => finish('aborted');
            const timer = setTimeout(() => finish('timeout'), Math.max(0, timeoutMs));
            this.waiters.add(onChange);
            signal.addEventListener('abort', onAbort, { once: true });
        });
    }
    /**
     * Wait until a matching post, timeout, cancellation, or a watched member terminal state.
     * @param swarmId - board id.
     * @param options - viewer, wait selector, offset, and timeout.
     * @param signal - cancellation.
     * @returns the wait outcome with matching posts and the latest board offset.
     */
    async wait(swarmId, options, signal) {
        const requested = options.timeoutSeconds ?? this.config.defaultWaitTimeoutSeconds;
        const effective = Math.min(requested, this.config.maxWaitTimeoutSeconds);
        const deadline = Date.now() + effective * 1000;
        const initial = this.requireBoard(swarmId);
        let offset = options.since === undefined
            ? initial.posts.length
            : Math.min(Math.max(0, options.since), initial.posts.length);
        for (;;) {
            signal.throwIfAborted();
            const board = this.requireBoard(swarmId);
            const hits = findWaitHits(board, { ...options, since: offset });
            if (hits.length > 0) {
                const selected = selectWaitHits(hits, this.config, board.posts.length);
                return {
                    outcome: 'hit',
                    entries: selected.entries,
                    offset: board.posts.length,
                    ...(selected.note === undefined ? {} : { note: selected.note }),
                };
            }
            if (options.from !== undefined) {
                const target = board.members.find(member => member.name === options.from);
                if (target !== undefined && (target.status === 'completed' || target.status === 'failed' || target.status === 'aborted')) {
                    return boundWaitResult({
                        outcome: 'terminal',
                        entries: [],
                        offset: board.posts.length,
                        note: `${target.name} ${target.status}${target.reason === undefined ? '' : `: ${target.reason}`} (no new posts)`,
                    }, this.config);
                }
            }
            offset = board.posts.length;
            const remaining = deadline - Date.now();
            if (remaining <= 0) {
                return boundWaitResult({ outcome: 'timeout', entries: [], offset: board.posts.length, note: `timeout after ${effective}s` }, this.config);
            }
            const change = await this.waitForChange(signal, remaining);
            if (change === 'aborted')
                signal.throwIfAborted();
        }
    }
}
//# sourceMappingURL=board.js.map