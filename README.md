---
description: "Parallel subagent swarms with a durable shared discussion board, wait, digest, and optional synthesis for DeepSeek Harness 0.3."
---

# @snnh/dsh-swarm

A Host plugin for DeepSeek Harness 0.3 that runs a batch of subagents from one prompt template, lets them coordinate through a durable shared discussion board, waits for teammate input without extra LLM turns, and optionally merges their conclusions with one no-tool synthesis call. The tool set follows the A4 Swarm workflow from Open Web Code and adapts it to DSH subagents, Agent Tools scoping, storage domains, and role/model routing.

## Install

Requires DSH 0.3.x (developed and tested against `0.3.0-rc.3`; peers accept `>=0.3.0-rc.1`) and Node.js 24 or newer.

```sh
dsh plugin --profile <profile> add @snnh/dsh-swarm
```

For a source checkout, link it into the checkout with `DSH_CHECKOUT=/path/to/deepseek-harness npm run link:dev`, then install the package directory through **Plugins > Add plugin** (or `plugin_manager` `install_bundle`). The bundle patch inserts one row:

```yaml
- id: swarm
  name: '@snnh/dsh-swarm'
  config: {}
```

The standard `base` composition supplies the required `subagents`, `agents`, `tools`, `storage`, `storage-domain`, and `spawn` subagent provider. If you configure another subagent provider, it must be a local continuable provider. DSH 0.3.0-rc.3 is the verified baseline; newer 0.3.x releases may change these seams.

## Tools

| Tool | Visible to | Purpose |
|---|---|---|
| `spawn_swarm` | Orchestrators | Launch 2–`maxMembers` members from a template, collect ordered conclusions, and return a broadcast board digest plus optional synthesis. |
| `swarm_board_post` | Active swarm members only | Post a broadcast or private finding, question, request, blocker, progress note, or decision. |
| `swarm_board_read` | Active swarm members only | Read the board with incremental `since`, `kind`, `from`, `to`, and `mine` filters. |
| `swarm_wait` | Active swarm members only | Wait for a private post/@mention, any post, or a named member; returns early when a watched member is terminal. |

Board tools are registered in an `AgentToolRegistry` and exposed only to live members of an active swarm. The orchestrator, unrelated agents, and resumed non-member children do not see them.

### `spawn_swarm`

`prompt_template` must contain `{{item}}`; each item replaces the placeholder and must produce a distinct filled prompt. Items may be plain strings or objects with `task`, optional `name`, optional `agent_preset`, and either `role` or `provider` + `model` + optional `reasoning_effort`. An item route replaces the call-level route for that item. Between 2 and `maxMembers` items are accepted.

Members run concurrently up to `maxConcurrentMembers`. The plugin also retries a start rejected with `ACTIVATION_LIMIT_REACHED` as the host subagent tree releases capacity, so a batch larger than the global subagent limit queues instead of failing. Only final member conclusions, the broadcast board digest, and an optional synthesis report return to the orchestrator; each conclusion is capped by `maxConclusionChars` and marked when truncated. A failed member is isolated; all members failing fails the tool with `SWARM_ALL_FAILED`.

Each member receives a durable initial task containing the swarm id, position, roster (roles, models, task excerpts), board workflow, and its filled prompt. No new system-prompt section is added; the member prompt and board tool results are ordinary logged child-session content.

### Routing and presets

- Omit route fields to inherit the parent agent model. `defaultRole` applies when a member omits role and no explicit route is given.
- `role` resolves through an installed `@snnh/dsh-role-config` Host service (`ctx.modelRoles`). Missing role-config or an unknown role fails before any member starts.
- Explicit `provider` + `model` follows the host `subagentModelSelection` policy: while selection is disabled, only the parent route is allowed; while enabled, the live allowlist authorizes the route.
- `agent_preset` selects a DSH agent preset for members (default is the plugin `agentPreset`, otherwise the parent composition) when the configured subagent provider supports `agentPreset` and the `agent-presets` service is mounted.
- `reasoning_effort` requires an explicit `provider` + `model` route and is preflighted through the live LLM runtime when available.

### Coordination board

Each swarm gets one durable board record in the `swarm_board` storage domain (`boards` table, schema-validated by zod). The roster records each member name, preset, role, provider/model, task excerpt, and lifecycle state. Posts have an id, 1-based sequence offset, timestamp, author, kind, optional recipient, priority, and optional `replyTo`.

- **Visibility:** broadcasts are visible to all members; a private post (`to=<member>`) is visible only to its sender and recipient. You always see your own posts and broadcasts.
- **Mentions:** `@<member>` matches an exact roster name not embedded in a longer identifier, so `@reader-2` does not mention `reader`.
- **Priority section:** when more than `boardAggregateThreshold` visible posts match a read, older broadcasts are aggregated by member and kind while older private posts and @mentions to the viewer stay verbatim in the priority section. Recent entries are capped by `boardRecentPosts` and `boardMaxBytes`.
- **Digest privacy:** the board digest returned with `spawn_swarm` includes broadcasts only; private posts never enter the orchestrator digest. Decisions and blockers are pinned and the last broadcasts are included.
- **Durability:** writes use the storage-domain write chain and fail loudly (`SWARM_BOARD_WRITE_FAILED`) rather than silently dropping posts. The board survives plugin reload and storage reopen. Live membership, active tool visibility, and an in-flight `spawn_swarm` call are process-local: a Host restart interrupts active subagents as usual, and the board record remains available in storage for inspection.

### Waiting

`swarm_wait` waits on board changes through in-process notifications (no file watching or polling loop). Default waits up to `defaultWaitTimeoutSeconds` for private posts or @mentions addressed to the caller; `from=<member>` waits for that member and returns `terminal` early once the member completed, failed, or aborted without new posts; `any` wakes on any other member post. `timeoutSeconds` is capped at `maxWaitTimeoutSeconds`. Pass `since` from an earlier read or wait; omitting it starts at the current board end. Cancellation rejects with an `AbortError` (`ABORTED`). Waiting consumes no extra LLM turns but still occupies the member subagent slot.

### Synthesis

Pass `synthesize: {}` (or route fields) to run one extra no-tool LLM call after all members finish. The call receives the task template, member conclusions, and the broadcast board digest, and is asked to produce Key findings / Disagreements / Risks / Decisions / Todos attributed to members and models. Its route uses the synthesize role/provider/model fields (following the same policy) or the parent route when omitted. Synthesis failure returns the raw conclusions plus a visible failed synthesis note; it does not fail the swarm. Cancellation still aborts the tool.

## Configuration

Defaults come from the plugin Config schema; direct `apply()` validates the same bounds and fails with `SWARM_CONFIG_INVALID`.

| Field | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Register swarm tools while true. |
| `provider` | `spawn` | Registered local continuable subagent provider used for members. |
| `maxMembers` | `16` | Maximum items in one `spawn_swarm` call (2–64). |
| `maxConcurrentMembers` | `4` | Maximum members launched at once per call (1–64); overflow waits for capacity. |
| `maxPostChars` | `500` | Maximum characters kept from a board post (1–4000). |
| `maxConclusionChars` | `64000` | Maximum characters kept from one member conclusion (1–1000000). |
| `defaultWaitTimeoutSeconds` | `120` | Default `swarm_wait` timeout in seconds (1–3600). |
| `maxWaitTimeoutSeconds` | `300` | Cap for `swarm_wait` timeouts in seconds (1–3600); must be at least the default. |
| `boardRecentPosts` | `50` | Recent visible entries kept before older ones are aggregated (1–500). |
| `boardMaxBytes` | `8192` | Serialized entry byte budget for one read (256–1048576). |
| `boardAggregateThreshold` | `80` | Visible matching post count above which older entries are aggregated. |
| `boardAggregateBytes` | `4096` | Byte budget for the aggregated old-broadcast section. |
| `boardPriorityPosts` | `20` | Maximum old private/@mention entries kept in the priority section (0–500). |
| `boardDigestPinned` | `5` | Maximum decisions and maximum blockers pinned in the digest (0–100). |
| `boardDigestTail` | `3` | Maximum recent broadcasts in the digest (0–100). |
| `digestEntryChars` | `120` | Maximum characters per digest and aggregation entry (20–2000). |
| `taskExcerptChars` | `80` | Maximum characters of each member task shown in the roster (16–2000). |
| `defaultRole` | unset | Default role id for members when no role or explicit route is given. |
| `agentPreset` | unset | Default DSH agent preset for members; omitted joins the parent composition. |
| `synthesisEnabled` | `true` | Allow `spawn_swarm` to request the optional synthesis round. |

## Known limitations

- **Process-local live state:** board records persist in the storage domain, but active swarm membership, member tool scoping, and capacity waiters exist only in the running Host process. A Host restart interrupts active members; resumed non-member children do not regain board tools.
- **No Web UI or session toggle:** this first version registers Host tools only. There is no Swarm panel, card, composer badge, or per-session enable switch; enable or configure the plugin row in `cordis.yml`.
- **No per-member max turns:** DSH 0.3 subagents do not expose a per-child model-step limit. Use the runtime governor or preset policy for turn budgets.
- **Provider support:** members require a local continuable provider. Explicit routes require `agentOptions` support and presets require `agentPreset` support on the configured provider.
- **Single-record boards:** one swarm board is one storage record. Very large boards pay full-record write cost; configure aggregation limits and keep posts concise.
- **Private posts stay logged in child sessions:** the coordinator digest excludes private posts, but members' own tool calls and results remain in their session logs as required for model-visible history.
- **No cross-swarm board:** each `spawn_swarm` call has its own board and roster.

## Development

```sh
DSH_CHECKOUT=/path/to/deepseek-harness npm run link:dev
npm run typecheck
npm test
npm run build
```

Built `lib/` artifacts are committed and published. License: MIT.
