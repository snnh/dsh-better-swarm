/** Swarm orchestration: parallel DSH subagents, capacity queueing, board lifecycle, and synthesis. @module @snnh/dsh-better-swarm/swarm */
import { randomUUID } from 'node:crypto';
import { brandString } from '@deepseek-ai/dsh-brand';
import { extractTextContent } from '@deepseek-ai/dsh-llm/message';
import { resolveChildDepth, SubagentError } from '@deepseek-ai/dsh-subagent';
import { ToolArgsError, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools';
import { SwarmError } from './error.js';
import { isSessionRoot } from './membership.js';
import { buildMemberPrompt, buildSynthesisRequest, boundConclusion, memberLabel, taskExcerpt } from './prompt.js';
import { resolveMemberRoute, resolveSynthesisRoute } from './routing.js';
import { runSynthesis } from './synthesis.js';
import { boundSpawnResult } from './tool-schemas.js';
function errorText(error) {
    if (error instanceof Error)
        return error.message;
    return String(error);
}
function hasRouteFields(route) {
    return route.role !== undefined || route.provider !== undefined || route.model !== undefined || route.reasoning_effort !== undefined;
}
function routeRequestFromItem(item) {
    return {
        ...(item.role === undefined ? {} : { role: item.role }),
        ...(item.provider === undefined ? {} : { provider: item.provider }),
        ...(item.model === undefined ? {} : { model: item.model }),
        ...(item.reasoning_effort === undefined ? {} : { reasoning_effort: item.reasoning_effort }),
    };
}
function routeRequestFromCall(request) {
    return {
        ...(request.role === undefined ? {} : { role: request.role }),
        ...(request.provider === undefined ? {} : { provider: request.provider }),
        ...(request.model === undefined ? {} : { model: request.model }),
        ...(request.reasoning_effort === undefined ? {} : { reasoning_effort: request.reasoning_effort }),
    };
}
function assertAgentName(name, index) {
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(name) || name === 'lead') {
        throw new ToolArgsError([`item ${index + 1}: name must be 1-32 lowercase letters, digits, or hyphens starting with a letter, and cannot be "lead"`]);
    }
}
/** Orchestrates one `spawn_swarm` call over the managed DSH subagent runtime. */
export class SwarmEngine {
    ctx;
    config;
    board;
    membership;
    recorder;
    capacityWaiters = new Set();
    stepGuards = new Map();
    memberProgress = new Map();
    admission = Promise.resolve();
    /**
     * @param ctx - plugin context with subagents, agents, optional LLM, and model-role services.
     * @param config - resolved plugin configuration.
     * @param board - durable board service.
     * @param membership - per-agent member tool visibility.
     * @param recorder - Session-log projection recorder for the Client UI.
     */
    constructor(ctx, config, board, membership, recorder) {
        this.ctx = ctx;
        this.config = config;
        this.board = board;
        this.membership = membership;
        this.recorder = recorder;
        ctx.on('subagent/end', () => {
            for (const waiter of [...this.capacityWaiters])
                waiter();
        });
        ctx.on('session/event', (session, event) => {
            if (event.type === 'step/start') {
                const guard = this.stepGuards.get(session.id);
                if (guard !== undefined) {
                    guard.steps += 1;
                    if (guard.steps > guard.limit) {
                        guard.exceeded = true;
                        if (guard.activation !== undefined) {
                            void guard.activation.dispose().catch((error) => {
                                this.warn(`swarm: could not stop member session "${session.id}" after max turns`, error);
                            });
                        }
                    }
                }
                const progress = this.memberProgress.get(session.id);
                if (progress !== undefined) {
                    progress.turns += 1;
                    this.scheduleProgress(progress);
                }
                return;
            }
            if (event.type === 'tool/call') {
                const progress = this.memberProgress.get(session.id);
                if (progress !== undefined) {
                    progress.toolsUsed += 1;
                    this.scheduleProgress(progress);
                }
            }
        }, { global: true });
    }
    scheduleProgress(progress) {
        if (progress.scheduled)
            return;
        progress.scheduled = true;
        queueMicrotask(() => {
            progress.scheduled = false;
            if (this.memberProgress.get(progress.childId) !== progress)
                return;
            const at = Date.now();
            void this.board.updateMemberProgress(progress.swarmId, progress.member, { turns: progress.turns, toolsUsed: progress.toolsUsed }, at).catch((error) => {
                this.warn(`swarm: could not record progress for member "${progress.member}"`, error);
            });
        });
    }
    waitForCapacity(parent, signal) {
        signal.throwIfAborted();
        const capacity = this.ctx.subagents.capacityOf(parent);
        if (capacity.running < capacity.limit)
            return Promise.resolve();
        return new Promise((resolve, reject) => {
            let settled = false;
            let timer;
            const cleanup = () => {
                if (timer !== undefined)
                    clearTimeout(timer);
                this.capacityWaiters.delete(onChange);
                signal.removeEventListener('abort', onAbort);
            };
            const finish = () => {
                if (settled)
                    return;
                settled = true;
                cleanup();
                resolve();
            };
            const fail = () => {
                if (settled)
                    return;
                settled = true;
                cleanup();
                reject(signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'));
            };
            const onChange = () => {
                try {
                    const current = this.ctx.subagents.capacityOf(parent);
                    if (current.running < current.limit)
                        finish();
                }
                catch (error) {
                    if (settled)
                        return;
                    settled = true;
                    cleanup();
                    reject(error);
                }
            };
            const onAbort = () => fail();
            this.capacityWaiters.add(onChange);
            signal.addEventListener('abort', onAbort, { once: true });
            try {
                if (signal.aborted) {
                    fail();
                    return;
                }
                const latest = this.ctx.subagents.capacityOf(parent);
                if (latest.running < latest.limit) {
                    finish();
                    return;
                }
                timer = setTimeout(onChange, 1000);
            }
            catch (error) {
                settled = true;
                cleanup();
                reject(error);
            }
        });
    }
    async withAdmission(work) {
        const previous = this.admission;
        let release;
        this.admission = new Promise((resolve) => { release = resolve; });
        await previous;
        try {
            return await work();
        }
        finally {
            release();
        }
    }
    async startWithCapacity(spec, parent, signal, markStarted) {
        return this.withAdmission(async () => {
            for (;;) {
                signal.throwIfAborted();
                await this.waitForCapacity(parent, signal);
                signal.throwIfAborted();
                await markStarted();
                signal.throwIfAborted();
                try {
                    return await this.ctx.subagents.startActivation(spec);
                }
                catch (error) {
                    if (signal.aborted)
                        signal.throwIfAborted();
                    if (error instanceof SubagentError && error.code === 'ACTIVATION_LIMIT_REACHED')
                        continue;
                    throw error;
                }
            }
        });
    }
    warn(message, error) {
        this.ctx.logger.warn(`${message}: ${errorText(error)}`);
    }
    async safeAbortQueued(swarmId, reason) {
        try {
            await this.board.abortQueuedMembers(swarmId, Date.now(), reason);
        }
        catch (error) {
            this.warn(`swarm: could not mark queued members aborted for board "${swarmId}"`, error);
        }
    }
    async markStarted(swarmId, member, signal) {
        signal.throwIfAborted();
        try {
            await this.board.markMemberStarted(swarmId, member, Date.now());
        }
        catch (error) {
            this.warn(`swarm: could not mark member "${member}" started`, error);
        }
    }
    async markEnded(swarmId, member, status, reason, progress) {
        try {
            await this.board.markMemberEnded(swarmId, member, status, Date.now(), reason, progress);
        }
        catch (error) {
            this.warn(`swarm: could not mark member "${member}" ${status}`, error);
        }
    }
    async runMember(input) {
        const { parent, providerName, swarmId, index, route, agentOptions, preset, member, childId, prompt, roster, maxDepth, maxTurns, signal } = input;
        const base = {
            index: index + 1,
            name: member.name,
            ...(route.role === undefined ? {} : { role: route.role }),
            provider: route.provider,
            model: route.model,
        };
        this.membership.register(childId, { swarmId, member: member.name, index: index + 1, total: roster.length });
        const guard = maxTurns === undefined ? undefined : { limit: maxTurns, steps: 0, exceeded: false };
        if (guard !== undefined)
            this.stepGuards.set(childId, guard);
        const progress = { childId, swarmId, member: member.name, turns: 0, toolsUsed: 0, scheduled: false };
        this.memberProgress.set(childId, progress);
        const markEnded = async (status, reason) => {
            await this.markEnded(swarmId, member.name, status, reason, { turns: progress.turns, toolsUsed: progress.toolsUsed });
        };
        const outcomeProgress = () => ({ turns: progress.turns, toolsUsed: progress.toolsUsed });
        let activation;
        try {
            signal.throwIfAborted();
            const spec = {
                provider: providerName,
                label: memberLabel(swarmId, index + 1, roster.length, member.taskExcerpt),
                name: member.name,
                childId,
                prompt: [{ type: 'text', text: prompt }],
                parent,
                signal,
                delivery: 'caller',
                ...(preset === undefined ? {} : { agentPreset: preset }),
                ...(agentOptions === undefined ? {} : { agentOptions }),
                ...(maxDepth === undefined ? {} : { maxDepth }),
            };
            activation = await this.startWithCapacity(spec, parent, signal, () => this.markStarted(swarmId, member.name, signal));
            const active = activation;
            if (guard !== undefined) {
                guard.activation = active;
                if (guard.exceeded) {
                    void active.dispose().catch((error) => {
                        this.warn(`swarm: could not stop member "${member.name}" after max turns`, error);
                    });
                }
            }
            const cancelOnAbort = () => {
                void active.dispose().catch((disposeError) => {
                    this.warn(`swarm: could not cancel member "${member.name}" on abort`, disposeError);
                });
            };
            if (signal.aborted)
                cancelOnAbort();
            else
                signal.addEventListener('abort', cancelOnAbort, { once: true });
            let result;
            try {
                result = await active.result;
            }
            catch (error) {
                signal.removeEventListener('abort', cancelOnAbort);
                if (guard?.exceeded === true && !signal.aborted) {
                    const detail = `maximum model steps exceeded (${guard.steps}/${guard.limit})`;
                    await markEnded('failed', detail);
                    return { ...base, status: 'failed', childId, stopReason: 'max_turns', error: detail, ...outcomeProgress() };
                }
                if (signal.aborted) {
                    await markEnded('aborted', errorText(error));
                    return { ...base, status: 'aborted', childId, stopReason: 'aborted', error: errorText(error), ...outcomeProgress() };
                }
                await markEnded('failed', errorText(error));
                return { ...base, status: 'failed', childId, error: errorText(error), ...outcomeProgress() };
            }
            signal.removeEventListener('abort', cancelOnAbort);
            if (guard?.exceeded === true) {
                const detail = `maximum model steps exceeded (${guard.steps}/${guard.limit})`;
                await markEnded('failed', detail);
                return { ...base, status: 'failed', childId, stopReason: 'max_turns', error: detail, ...outcomeProgress() };
            }
            if (result.stopReason === 'completed') {
                const text = extractTextContent(result.output, { trim: true });
                if (text.length === 0) {
                    await markEnded('completed');
                    return { ...base, status: 'completed', childId, ...outcomeProgress() };
                }
                const bounded = boundConclusion(text, this.config.maxConclusionChars);
                await markEnded('completed');
                return {
                    ...base,
                    status: 'completed',
                    childId,
                    conclusion: bounded.text,
                    ...(bounded.truncated ? { conclusionTruncated: true } : {}),
                    ...outcomeProgress(),
                };
            }
            const status = result.stopReason === 'aborted' ? 'aborted' : 'failed';
            const detail = result.diagnostic ?? `subagent ended with stop reason "${result.stopReason}"`;
            await markEnded(status, detail);
            return { ...base, status, childId, stopReason: result.stopReason, error: detail, ...outcomeProgress() };
        }
        catch (error) {
            if (guard?.exceeded === true && !signal.aborted) {
                const detail = `maximum model steps exceeded (${guard.steps}/${guard.limit})`;
                await markEnded('failed', detail);
                return {
                    ...base,
                    status: 'failed',
                    ...(activation === undefined ? {} : { childId: activation.childId }),
                    stopReason: 'max_turns',
                    error: detail,
                    ...outcomeProgress(),
                };
            }
            if (signal.aborted) {
                await markEnded('aborted', errorText(error));
                return {
                    ...base,
                    status: 'aborted',
                    ...(activation === undefined ? {} : { childId: activation.childId }),
                    stopReason: 'aborted',
                    error: errorText(error),
                    ...outcomeProgress(),
                };
            }
            await markEnded('failed', errorText(error));
            return {
                ...base,
                status: 'failed',
                ...(activation === undefined ? {} : { childId: activation.childId }),
                error: errorText(error),
                ...outcomeProgress(),
            };
        }
        finally {
            if (activation !== undefined) {
                try {
                    await activation.dispose();
                }
                catch (error) {
                    this.warn(`swarm: could not dispose member "${member.name}"`, error);
                }
            }
            this.membership.unregister(childId);
            this.stepGuards.delete(childId);
            this.memberProgress.delete(childId);
        }
    }
    async synthesize(swarmId, request, route, outcomes, roster, boardDigest, signal) {
        const base = {
            ...(route.role === undefined ? {} : { role: route.role }),
            provider: route.provider,
            model: route.model,
        };
        try {
            const { system, userText } = buildSynthesisRequest(request.promptTemplate, outcomes, roster, boardDigest);
            this.recorder.recordSynthesis(swarmId, 'running', route.provider, route.model, Date.now(), route.role === undefined ? {} : { role: route.role });
            const reply = await runSynthesis(this.ctx, route, system, userText, signal, this.config.maxSynthesisChars, request.synthesize?.maxTurns ?? 1);
            return {
                ...base,
                status: 'completed',
                report: reply.report,
                ...(reply.truncated ? { truncated: true } : {}),
                turns: reply.turns,
                usage: reply.usage,
            };
        }
        catch (error) {
            if (signal.aborted) {
                this.recorder.recordSynthesis(swarmId, 'failed', route.provider, route.model, Date.now(), { error: errorText(error), ...(route.role === undefined ? {} : { role: route.role }) });
                signal.throwIfAborted();
            }
            return { ...base, status: 'failed', error: errorText(error) };
        }
    }
    /**
     * Execute one normalized spawn request to completion.
     * @param request - validated template, items, routing, and optional synthesis fields.
     * @param parent - calling agent.
     * @param signal - combined caller and plugin cancellation.
     * @returns canonical swarm result; throws for invalid arguments or an all-failed batch.
     */
    async spawn(request, parent, signal) {
        signal.throwIfAborted();
        if (!isSessionRoot(this.ctx, parent)) {
            throw new ToolContextUnavailableError('spawn_swarm is available only to a live root Session agent');
        }
        if (request.items.length < 2 || request.items.length > this.config.maxMembers) {
            throw new ToolArgsError([`items must contain between 2 and ${this.config.maxMembers} entries`]);
        }
        if (!request.promptTemplate.includes('{{item}}')) {
            throw new ToolArgsError(['prompt_template must contain the {{item}} placeholder']);
        }
        for (const [index, item] of request.items.entries()) {
            if (item.task.trim().length === 0) {
                throw new ToolArgsError([`item ${index + 1}: task must be non-empty`]);
            }
        }
        const prompts = request.items.map(item => request.promptTemplate.split('{{item}}').join(item.task));
        if (new Set(prompts).size !== prompts.length) {
            throw new ToolArgsError(['items must produce distinct filled-in prompts']);
        }
        const providerName = this.config.provider;
        const provider = this.ctx.subagents.getProvider(providerName);
        if (provider === undefined) {
            throw new ToolContextUnavailableError(`spawn_swarm requires subagent provider "${providerName}"; register it or update the swarm provider configuration`);
        }
        if (provider.continuable !== true) {
            throw new SwarmError('SWARM_PROVIDER_UNSUPPORTED', `subagent provider "${providerName}" is not a continuable local provider; swarm members need local agent sessions`);
        }
        const maxDepth = this.ctx.subagents.resolveMaxDepth(this.config.maxDepth);
        if (maxDepth !== undefined && provider.capabilities.depthLimit !== true) {
            throw new SwarmError('SWARM_PROVIDER_UNSUPPORTED', `subagent provider "${providerName}" cannot enforce maxDepth (no depthLimit capability); configure maxDepth: "provider-managed" or use a provider with depthLimit`);
        }
        resolveChildDepth(parent, maxDepth);
        const swarmId = `sw-${randomUUID().replace(/-/g, '').slice(0, 8)}`;
        const short = swarmId.slice(3);
        const callRoute = routeRequestFromCall(request);
        const presets = [];
        const maxTurnsLimits = [];
        const names = [];
        const seenNames = new Set();
        for (const [index, item] of request.items.entries()) {
            const preset = item.agentPreset ?? request.agentPreset ?? this.config.agentPreset;
            const maxTurns = item.maxTurns ?? request.maxTurns ?? this.config.memberMaxTurns;
            if (maxTurns !== undefined && (!Number.isSafeInteger(maxTurns) || maxTurns < 1 || maxTurns > 1000)) {
                throw new ToolArgsError([`item ${index + 1}: max_turns must be an integer between 1 and 1000`]);
            }
            maxTurnsLimits.push(maxTurns);
            if (preset !== undefined) {
                if (provider.capabilities.agentPreset !== true || provider.inheritsParentContext) {
                    throw new SwarmError('SWARM_PROVIDER_UNSUPPORTED', provider.inheritsParentContext
                        ? `subagent provider "${providerName}" inherits the parent context and cannot select an independent agent preset`
                        : `subagent provider "${providerName}" does not support agent preset selection`);
                }
                const presetService = this.ctx.get('agentPresets');
                if (presetService === undefined) {
                    throw new ToolContextUnavailableError('spawn_swarm agent preset selection requires the agent-presets service');
                }
            }
            presets.push(preset);
            const name = item.name ?? `swarm-${short}-${index + 1}`;
            assertAgentName(name, index);
            if (seenNames.has(name)) {
                throw new ToolArgsError([`item ${index + 1}: duplicate member name "${name}"`]);
            }
            seenNames.add(name);
            names.push(name);
        }
        const routes = await Promise.all(request.items.map((item) => {
            signal.throwIfAborted();
            const itemRoute = routeRequestFromItem(item);
            const routeRequest = hasRouteFields(itemRoute) ? itemRoute : callRoute;
            return resolveMemberRoute(this.ctx, parent, routeRequest, this.config, signal);
        }));
        if (routes.some(route => route.agentOptions !== undefined) && provider.capabilities.agentOptions !== true) {
            throw new SwarmError('SWARM_PROVIDER_UNSUPPORTED', `subagent provider "${providerName}" does not support child model selection`);
        }
        let synthesisRoute;
        if (request.synthesize !== undefined) {
            if (!this.config.synthesisEnabled) {
                throw new ToolArgsError(['synthesis is disabled by swarm configuration; omit synthesize or enable synthesisEnabled']);
            }
            if (this.ctx.get('llm') === undefined) {
                throw new ToolContextUnavailableError('spawn_swarm synthesis requires the LLM service');
            }
            synthesisRoute = await resolveSynthesisRoute(this.ctx, parent, request.synthesize, signal);
        }
        signal.throwIfAborted();
        const childIds = request.items.map(() => brandString(randomUUID()));
        const members = request.items.map((item, index) => {
            const memberRoute = routes[index];
            const preset = presets[index];
            return {
                index: index + 1,
                name: names[index],
                childId: childIds[index],
                ...(preset === undefined ? {} : { preset }),
                ...(memberRoute.route.role === undefined ? {} : { role: memberRoute.route.role }),
                provider: memberRoute.route.provider,
                model: memberRoute.route.model,
                taskExcerpt: taskExcerpt(item.task, this.config),
                status: 'queued',
            };
        });
        const record = {
            id: swarmId,
            parentSessionId: parent.session.id,
            createdAt: Date.now(),
            members,
            posts: [],
        };
        await this.board.createBoard(record);
        this.recorder.attach(swarmId, parent.session);
        this.recorder.recordRoster(swarmId, record.createdAt, members);
        const endSwarm = (outcome, digest, synthesis) => {
            this.recorder.recordEnd(swarmId, Date.now(), outcome, digest, synthesis);
        };
        try {
            const outcomes = new Array(request.items.length);
            let next = 0;
            const worker = async () => {
                for (;;) {
                    if (signal.aborted)
                        return;
                    const index = next;
                    next += 1;
                    if (index >= request.items.length)
                        return;
                    const memberRoute = routes[index];
                    outcomes[index] = await this.runMember({
                        parent,
                        providerName,
                        swarmId,
                        index,
                        route: memberRoute.route,
                        agentOptions: memberRoute.agentOptions,
                        preset: presets[index],
                        member: members[index],
                        childId: childIds[index],
                        prompt: buildMemberPrompt(swarmId, members, members[index], prompts[index]),
                        roster: members,
                        maxDepth,
                        maxTurns: maxTurnsLimits[index],
                        signal,
                    });
                }
            };
            const settled = await Promise.allSettled(Array.from({ length: Math.min(this.config.maxConcurrentMembers, request.items.length) }, () => worker()));
            const rejected = settled.find((result) => result.status === 'rejected');
            if (signal.aborted) {
                await this.safeAbortQueued(swarmId, 'cancelled before start');
                signal.throwIfAborted();
            }
            if (rejected !== undefined) {
                await this.safeAbortQueued(swarmId, 'cancelled before start');
                throw rejected.reason;
            }
            const completed = outcomes.filter(outcome => outcome.status === 'completed');
            const failed = outcomes.filter(outcome => outcome.status === 'failed');
            const aborted = outcomes.filter(outcome => outcome.status === 'aborted');
            const baseResult = {
                swarmId,
                total: outcomes.length,
                succeeded: completed.length,
                failed: failed.length,
                aborted: aborted.length,
                members: outcomes,
            };
            if (completed.length === 0) {
                const lines = outcomeFailures(baseResult);
                const message = `all ${baseResult.total} swarm members failed:\n${lines}`;
                throw new SwarmError('SWARM_ALL_FAILED', message.length > this.config.maxOutputChars ? `${message.slice(0, this.config.maxOutputChars - 1)}…` : message);
            }
            const boardDigest = this.board.digest(swarmId);
            let synthesis;
            if (request.synthesize !== undefined && synthesisRoute !== undefined) {
                synthesis = await this.synthesize(swarmId, request, synthesisRoute, outcomes, members, boardDigest, signal);
                if (signal.aborted)
                    signal.throwIfAborted();
            }
            const bounded = boundSpawnResult({
                ...baseResult,
                ...(boardDigest === undefined ? {} : { boardDigest }),
                ...(synthesis === undefined ? {} : { synthesis }),
            }, this.config.maxOutputChars);
            endSwarm('completed', bounded.boardDigest, bounded.synthesis);
            return bounded;
        }
        catch (error) {
            endSwarm(signal.aborted ? 'aborted' : 'failed');
            throw error;
        }
    }
}
function outcomeFailures(result) {
    return result.members.map((member) => {
        return `[${member.index}/${result.total}] ${member.name} (${member.provider}/${member.model}) ${member.status}: ${member.error ?? 'unknown error'}`;
    }).join('\n');
}
//# sourceMappingURL=swarm.js.map