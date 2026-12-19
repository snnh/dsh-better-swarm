import { defineTool, ToolArgsError, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools';
import { SWARM_BOARD_KINDS, SWARM_POST_PRIORITIES } from './board-types.js';
import { isSessionRoot } from './membership.js';
import { SwarmError } from './error.js';
import { BOARD_POST_OUTPUT_SCHEMA, BOARD_READ_OUTPUT_SCHEMA, BOARD_WAIT_OUTPUT_SCHEMA, SPAWN_SWARM_OUTPUT_SCHEMA, renderBoardPost, renderBoardWait, swarmPresentationMeta, toMemberView, } from './tool-schemas.js';
import { formatBoardRead } from './board-format.js';
import { renderSpawnSwarm } from './tool-schemas.js';
function trimValue(value) {
    if (value === undefined)
        return undefined;
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
}
function parseMaxTurns(value, label) {
    if (value === undefined)
        return undefined;
    if (!Number.isSafeInteger(value) || value < 1 || value > 1000) {
        throw new ToolArgsError([`${label}: max_turns must be an integer between 1 and 1000`]);
    }
    return value;
}
function normalizeItem(raw) {
    if (typeof raw === 'string')
        return { task: raw };
    const name = trimValue(raw.name);
    const agentPreset = trimValue(raw.agent_preset);
    const role = trimValue(raw.role);
    const provider = trimValue(raw.provider);
    const model = trimValue(raw.model);
    const effort = trimValue(raw.reasoning_effort);
    return {
        task: raw.task,
        ...(name === undefined ? {} : { name }),
        ...(agentPreset === undefined ? {} : { agentPreset }),
        ...(role === undefined ? {} : { role }),
        ...(provider === undefined ? {} : { provider }),
        ...(model === undefined ? {} : { model }),
        ...(effort === undefined ? {} : { reasoning_effort: effort }),
        ...(raw.max_turns === undefined ? {} : { maxTurns: raw.max_turns }),
    };
}
function normalizeSynthesis(raw) {
    const role = trimValue(raw.role);
    const provider = trimValue(raw.provider);
    const model = trimValue(raw.model);
    const effort = trimValue(raw.reasoning_effort);
    const maxTurns = parseMaxTurns(raw.max_turns, 'synthesize');
    return {
        ...(role === undefined ? {} : { role }),
        ...(provider === undefined ? {} : { provider }),
        ...(model === undefined ? {} : { model }),
        ...(effort === undefined ? {} : { reasoning_effort: effort }),
        ...(maxTurns === undefined ? {} : { maxTurns }),
    };
}
function normalizeSpawnArgs(args) {
    const agentPreset = trimValue(args.agent_preset);
    const role = trimValue(args.role);
    const provider = trimValue(args.provider);
    const model = trimValue(args.model);
    const effort = trimValue(args.reasoning_effort);
    const maxTurns = args.max_turns;
    return {
        promptTemplate: args.prompt_template,
        items: args.items.map(normalizeItem),
        ...(agentPreset === undefined ? {} : { agentPreset }),
        ...(role === undefined ? {} : { role }),
        ...(provider === undefined ? {} : { provider }),
        ...(model === undefined ? {} : { model }),
        ...(effort === undefined ? {} : { reasoning_effort: effort }),
        ...(maxTurns === undefined ? {} : { maxTurns }),
        ...(args.synthesize === undefined ? {} : { synthesize: normalizeSynthesis(args.synthesize) }),
    };
}
function requireMember(deps, toolName, agent) {
    const context = deps.membership.contextOf(agent);
    if (context === undefined) {
        throw new ToolContextUnavailableError(`${toolName} is only available to active swarm members`);
    }
    return context;
}
function validateMemberFilter(board, swarmId, field, raw) {
    const value = trimValue(raw);
    if (value === undefined)
        return undefined;
    const target = board.requireBoard(swarmId);
    if (!target.members.some(member => member.name === value)) {
        const roster = target.members.map(member => member.name).join(', ');
        throw new ToolArgsError([`${field}: unknown swarm member "${value}"; roster: ${roster}`]);
    }
    return value;
}
/** Register `spawn_swarm` and the member-only board tools on the plugin context. */
export function registerSwarmTools(deps) {
    const { ctx, config, board, membership, engine, runtime, canSpawn } = deps;
    // Tool definitions capture descriptions at registration; refresh the two
    // count-bearing descriptions when live settings change.
    const syncToolDescriptions = () => {
        if (spawnTool !== undefined) {
            spawnTool.description = spawnDescription();
            const properties = Reflect.get(spawnTool.parameters, 'properties');
            if (typeof properties === 'object' && properties !== null) {
                const items = Reflect.get(properties, 'items');
                if (typeof items === 'object' && items !== null)
                    Reflect.set(items, 'description', spawnItemsDescription());
            }
        }
        if (postTool !== undefined) {
            postTool.description = postDescription();
        }
    };
    const spawnDescription = () => `Launch 2 to ${config.maxMembers} DSH subagents from one prompt template, one per item, running concurrently up to ${config.maxConcurrentMembers} with overflow queued and retried as subagent capacity frees. ` +
        'Each item replaces {{item}} in prompt_template, runs in its own context, and receives the swarm roster plus a shared durable discussion board (swarm_board_post, swarm_board_read, swarm_wait). ' +
        'Only final member conclusions (up to the configured character cap), a broadcast board digest, and an optional no-tool synthesis report are returned; private member posts stay private between sender and recipient. ' +
        'Use subagent instead for a single task. An item\'s role or provider/model fields replace the call-level route for that item.';
    const spawnItemsDescription = () => `Values substituted for {{item}}. Supply 2 to ${config.maxMembers} items; filled prompts must be distinct. A string is shorthand for { task }. Item-level name, agent_preset, and route fields override call-level defaults.`;
    const postDescription = () => `Post to your swarm's shared discussion board. Defaults to a broadcast finding. Use kind for structured collaboration, to=<member> for a private post visible only to that member and you, replyTo=<post id> to reply (a reply to a private post stays private to the same pair unless to is given), and priority=high for urgent items. Text is trimmed and truncated to ${config.maxPostChars} characters. Pass direct=true with to=<member> to also deliver the text as a direct message to that running member.`;
    let spawnTool;
    let postTool;
    spawnTool = defineTool({
        name: 'spawn_swarm',
        host: 'independent',
        description: spawnDescription(),
        parameters: {
            prompt_template: {
                type: 'string',
                required: true,
                description: 'Prompt template for every member; must contain the {{item}} placeholder where each item task is substituted.',
            },
            items: {
                type: 'array',
                required: true,
                description: `Values substituted for {{item}}. Supply 2 to ${config.maxMembers} items; filled prompts must be distinct. A string is shorthand for { task }. Item-level name, agent_preset, and route fields override call-level defaults.`,
                items: {
                    oneOf: [
                        { type: 'string' },
                        {
                            type: 'object',
                            additionalProperties: false,
                            properties: {
                                task: { type: 'string', required: true, description: 'Value substituted for {{item}} for this member.' },
                                name: { type: 'string', description: 'Optional unique member name (lowercase letters, digits, or hyphens, 1-32 chars, starting with a letter; not lead). Defaults to a generated name.' },
                                agent_preset: { type: 'string', description: 'Optional DSH agent preset id for this member, overriding the call-level agent_preset.' },
                                role: { type: 'string', description: 'Optional role-config role id for this member, replacing the call-level route for this item.' },
                                provider: { type: 'string', description: 'Optional explicit provider route for this member; supply with model.' },
                                model: { type: 'string', description: 'Optional explicit model route for this member; supply with provider.' },
                                reasoning_effort: { type: 'string', description: 'Optional reasoning effort for an explicit provider + model route.' },
                                max_turns: { type: 'integer', description: 'Optional maximum model steps for this member; overrides the call-level max_turns.' },
                            },
                        },
                    ],
                },
            },
            agent_preset: {
                type: 'string',
                description: 'Optional DSH agent preset id applied to members unless an item overrides it; omit to join the parent composition.',
            },
            role: {
                type: 'string',
                description: 'Optional role-config role id applied to members unless an item overrides the route; omit to inherit the parent model (or the configured defaultRole). Cannot be combined with provider/model.',
            },
            provider: {
                type: 'string',
                description: 'Optional explicit child provider route; supply with model and follow the host subagent model selection policy. Cannot be combined with role.',
            },
            model: {
                type: 'string',
                description: 'Optional explicit child model route; supply with provider. Cannot be combined with role.',
            },
            reasoning_effort: {
                type: 'string',
                description: 'Optional reasoning effort for an explicit provider + model route; requires both fields.',
            },
            max_turns: {
                type: 'integer',
                description: 'Maximum model steps per member before Swarm stops it; omit to use the configured memberMaxTurns or no limit. Item max_turns overrides this value.',
            },
            synthesize: {
                type: 'object',
                additionalProperties: false,
                description: 'Optional final no-tool LLM round that merges member conclusions and the broadcast board digest into a structured report. Omit to skip; route fields default to the parent model. On failure the raw conclusions are still returned with an error note.',
                properties: {
                    role: { type: 'string', description: 'Optional role-config role id for the synthesis model.' },
                    provider: { type: 'string', description: 'Optional explicit provider for synthesis; supply with model.' },
                    model: { type: 'string', description: 'Optional explicit model for synthesis; supply with provider.' },
                    reasoning_effort: { type: 'string', description: 'Optional reasoning effort for explicit synthesis provider + model.' },
                    max_turns: { type: 'integer', description: 'Optional maximum synthesis model calls when the reply is truncated at the output limit; each continuation resumes exactly where the previous reply stopped. Defaults to 1, range 1-1000.' },
                },
            },
        },
        output: {
            schema: SPAWN_SWARM_OUTPUT_SCHEMA,
            render: (_args, value) => renderSpawnSwarm(value, config.maxOutputChars),
            presentationMeta: (_args, value) => swarmPresentationMeta(value, config.maxOutputChars),
        },
        isConcurrencySafe: () => true,
        async execute(args, exec) {
            if (exec.agent === undefined)
                throw new ToolContextUnavailableError('spawn_swarm requires a calling Agent');
            const parent = exec.agent;
            if (membership.contextOf(parent) !== undefined) {
                throw new ToolContextUnavailableError('spawn_swarm is not available to swarm members');
            }
            if (!isSessionRoot(ctx, parent)) {
                throw new ToolContextUnavailableError('spawn_swarm is available only to a live root Session agent');
            }
            if (!canSpawn(parent)) {
                throw new SwarmError('SWARM_DISABLED', 'Swarm tools are disabled for this session; run /swarm on to enable them');
            }
            const request = normalizeSpawnArgs(args);
            return runtime.track(exec.signal, signal => engine.spawn(request, parent, signal));
        },
    });
    ctx.effect(() => membership.tools.register(spawnTool), 'swarm.tool.spawn_swarm');
    ctx.effect(() => ctx.tools.include(membership.tools), 'swarm.board-tools');
    postTool = defineTool({
        name: 'swarm_board_post',
        host: 'independent',
        description: postDescription(),
        parameters: {
            text: { type: 'string', required: true, description: 'Concise finding, question, request, blocker, progress, or decision.' },
            kind: { type: 'string', enum: [...SWARM_BOARD_KINDS], description: 'Collaboration kind; defaults to finding.' },
            to: { type: 'string', description: 'Roster member name for a private post visible only to that member and you.' },
            direct: { type: 'boolean', description: 'Deliver this private post (requires to=<member>) as a direct message to that member when it is running; delivery failures are reported without failing the post.' },
            priority: { type: 'string', enum: [...SWARM_POST_PRIORITIES], description: 'Post priority; defaults to normal.' },
            replyTo: { type: 'string', description: 'Existing post id this post replies to.' },
        },
        output: {
            schema: BOARD_POST_OUTPUT_SCHEMA,
            render: (_args, value) => renderBoardPost(value, config.maxPostChars),
        },
        isConcurrencySafe: () => false,
        async execute(args, exec) {
            const caller = requireMember(deps, 'swarm_board_post', exec.agent);
            return runtime.track(exec.signal, async (signal) => {
                const text = args.text.trim();
                if (text.length === 0)
                    throw new ToolArgsError(['text must be non-empty']);
                const snapshot = board.requireBoard(caller.swarmId);
                const to = args.to === undefined ? undefined : trimValue(args.to);
                if (args.to !== undefined && to === undefined)
                    throw new ToolArgsError(['to must be a non-empty member name']);
                if (to !== undefined && !snapshot.members.some(member => member.name === to)) {
                    const roster = snapshot.members.map(member => member.name).join(', ');
                    throw new ToolArgsError([`to: unknown swarm member "${to}"; roster: ${roster}`]);
                }
                const replyTo = args.replyTo === undefined ? undefined : trimValue(args.replyTo);
                if (args.replyTo !== undefined && replyTo === undefined)
                    throw new ToolArgsError(['replyTo must be a non-empty post id']);
                const original = replyTo === undefined ? undefined : snapshot.posts.find(post => post.id === replyTo
                    && (post.to === undefined || post.to === caller.member || post.from === caller.member));
                if (replyTo !== undefined && original === undefined) {
                    throw new ToolArgsError([`replyTo: no post with id "${replyTo}" exists on this board`]);
                }
                if (args.direct === true && to === undefined) {
                    throw new ToolArgsError(['direct: requires to=<member> naming a single recipient']);
                }
                let effectiveTo = to;
                if (effectiveTo === undefined && original?.to !== undefined) {
                    effectiveTo = original.from === caller.member ? original.to : original.from;
                }
                const kind = args.kind ?? 'finding';
                const priority = args.priority ?? 'normal';
                signal.throwIfAborted();
                const receipt = await board.appendPost(caller.swarmId, caller.member, {
                    text,
                    kind,
                    priority,
                    ...(effectiveTo === undefined ? {} : { to: effectiveTo }),
                    ...(replyTo === undefined ? {} : { replyTo }),
                });
                const result = {
                    id: receipt.id, seq: receipt.seq, ts: receipt.ts, truncated: receipt.truncated,
                };
                if (args.direct === true && effectiveTo !== undefined) {
                    const target = snapshot.members.find(member => member.name === effectiveTo);
                    if (target?.status !== 'started' || target.childId === undefined) {
                        result.delivered = false;
                        result.deliveryError = `member "${effectiveTo}" is not running`;
                    }
                    else if (exec.agent === undefined) {
                        result.delivered = false;
                        result.deliveryError = 'calling agent is unavailable';
                    }
                    else {
                        try {
                            await ctx.subagents.sendMessage(exec.agent, target.childId, [{ type: 'text', text: `[Swarm board direct message from ${caller.member}] ${text}` }], { signal });
                            result.delivered = true;
                        }
                        catch (error) {
                            if (signal.aborted)
                                signal.throwIfAborted();
                            result.delivered = false;
                            result.deliveryError = error instanceof Error ? error.message : String(error);
                        }
                    }
                }
                return result;
            });
        },
    });
    ctx.effect(() => membership.tools.register(postTool), 'swarm.tool.swarm_board_post');
    ctx.on('loader/volatile-update', syncToolDescriptions);
    ctx.effect(() => membership.tools.register(defineTool({
        name: 'swarm_board_read',
        host: 'independent',
        description: 'Read your swarm\'s shared discussion board. You see broadcasts, posts addressed to you (private messages and @mentions), and your own posts; private posts and @mentions addressed to you stay in a full priority section. Pass since=<offset> from a previous read or wait to get only newer posts; filter with kind, from, to, or mine.',
        parameters: {
            since: { type: 'integer', description: 'Offset from an earlier read or wait; only posts with a later offset are returned.' },
            kind: { type: 'string', enum: [...SWARM_BOARD_KINDS], description: 'Only show posts of this kind.' },
            from: { type: 'string', description: 'Only show posts by this roster member.' },
            to: { type: 'string', description: 'Only show posts addressed to this roster member.' },
            mine: { type: 'boolean', description: 'Only show posts you sent or that were addressed to you.' },
        },
        output: {
            schema: BOARD_READ_OUTPUT_SCHEMA,
            render: (_args, value) => [{ type: 'text', text: formatBoardRead(value) }],
        },
        isConcurrencySafe: () => true,
        execute(args, exec) {
            const caller = requireMember(deps, 'swarm_board_read', exec.agent);
            return runtime.track(exec.signal, async () => {
                const since = args.since ?? 0;
                if (!Number.isSafeInteger(since) || since < 0)
                    throw new ToolArgsError(['since must be a non-negative integer']);
                const from = validateMemberFilter(board, caller.swarmId, 'from', args.from);
                const to = validateMemberFilter(board, caller.swarmId, 'to', args.to);
                const read = board.read(caller.swarmId, {
                    ...(since > 0 ? { since } : {}),
                    viewer: caller.member,
                    ...(args.kind === undefined ? {} : { kind: args.kind }),
                    ...(from === undefined ? {} : { from }),
                    ...(to === undefined ? {} : { to }),
                    ...(args.mine === true ? { mine: true } : {}),
                });
                return {
                    entries: [...read.entries],
                    priority: [...read.priority],
                    aggregated: [...read.aggregated],
                    members: read.members.map(toMemberView),
                    offset: read.offset,
                    total: read.total,
                };
            });
        },
    })), 'swarm.tool.swarm_board_read');
    ctx.effect(() => membership.tools.register(defineTool({
        name: 'swarm_wait',
        host: 'independent',
        description: `Wait for matching activity on your swarm\'s shared board, up to timeoutSeconds (default ${config.defaultWaitTimeoutSeconds}, capped at ${config.maxWaitTimeoutSeconds}); no extra LLM turns are consumed, but your subagent slot stays occupied while waiting. Default waits for private posts or @mentions addressed to you; from waits for a specific member and returns early if that member finished or failed without new posts; any waits for any other member\'s post. Pass since from an earlier read/wait to include posts after that offset; default starts at the current board end.`,
        parameters: {
            from: { type: 'string', description: 'Wait for any new post by this other roster member; returns terminal early if that member already finished or failed.' },
            toMe: { type: 'boolean', description: 'Wait for private posts or @mentions addressed to you; this is the default when no from or any is given.' },
            any: { type: 'boolean', description: 'Wait for any new post by another member.' },
            since: { type: 'integer', description: 'Offset from an earlier read/wait; defaults to the current board end.' },
            timeoutSeconds: { type: 'number', description: `Wait timeout in seconds; default ${config.defaultWaitTimeoutSeconds}, capped at ${config.maxWaitTimeoutSeconds}.` },
        },
        output: {
            schema: BOARD_WAIT_OUTPUT_SCHEMA,
            render: (_args, value) => renderBoardWait(value),
        },
        isConcurrencySafe: () => true,
        async execute(args, exec) {
            const caller = requireMember(deps, 'swarm_wait', exec.agent);
            return runtime.track(exec.signal, async (signal) => {
                const from = validateMemberFilter(board, caller.swarmId, 'from', args.from);
                if (from === caller.member)
                    throw new ToolArgsError(['from must name another swarm member']);
                if (from !== undefined && (args.toMe === true || args.any === true)) {
                    throw new ToolArgsError(['from cannot be combined with toMe or any']);
                }
                if (args.toMe === true && args.any === true) {
                    throw new ToolArgsError(['toMe and any cannot both be true; omit both to wait for posts addressed to you']);
                }
                const since = args.since;
                if (since !== undefined && (!Number.isSafeInteger(since) || since < 0)) {
                    throw new ToolArgsError(['since must be a non-negative integer']);
                }
                const timeoutSeconds = args.timeoutSeconds;
                if (timeoutSeconds !== undefined && (!Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0)) {
                    throw new ToolArgsError(['timeoutSeconds must be a positive finite number']);
                }
                return board.wait(caller.swarmId, {
                    viewer: caller.member,
                    ...(from === undefined ? {} : { from }),
                    ...(args.toMe === true ? { toMe: true } : {}),
                    ...(args.any === true ? { any: true } : {}),
                    ...(since === undefined ? {} : { since }),
                    ...(timeoutSeconds === undefined ? {} : { timeoutSeconds }),
                }, signal);
            });
        },
    })), 'swarm.tool.swarm_wait');
}
//# sourceMappingURL=tools.js.map