---
description: "Parallel subagent swarms with a durable shared discussion board, Web UI, wait, digest, and optional synthesis for DeepSeek Harness 0.3."
---

# @snnh/dsh-better-swarm

A Host and Web Client plugin for DeepSeek Harness 0.3 that runs a batch of subagents from one prompt template, lets them coordinate through a durable shared discussion board, waits for teammate input without extra LLM turns, and optionally merges their conclusions with one no-tool synthesis call. The tool set follows the A4 Swarm workflow from Open Web Code and adapts it to DSH subagents, Agent Tools scoping, storage domains, and role/model routing. The browser half adds a Session panel Swarm section, a Swarm Conversation tab, a Plugins configuration page for live concurrency and behavior settings, a model-menu Swarm switch, `/swarm` command receipts, and dedicated chat tool cards.

## Install

Requires DSH 0.3.x (developed and tested against `0.3.0-rc.3`; peers accept `>=0.3.0-rc.1`) and Node.js 24 or newer.

```sh
dsh plugin --profile <profile> add @snnh/dsh-better-swarm
```

For a source checkout, link dependencies with `DSH_CHECKOUT=/path/to/deepseek-harness npm run link:dev`, then install the package directory through **Plugins > Add plugin** (or `plugin_manager` `install_bundle`). The bundle patch inserts one row:

```yaml
- id: swarm
  name: '@snnh/dsh-better-swarm'
  config: {}
```

The standard `base` composition supplies the required `subagents`, `agents`, `tools`, `storage`, `storage-domain`, `sessionProjections`, and `spawn` subagent provider. The Web UI loads through the package `./client` export when the profile composes the web app bundle (`dsh.client.platform: web`); a headless composition still gets the tools, projection, and `/swarm` command when `dsh-commands` is mounted. If you configure another subagent provider, it must be a local continuable provider. DSH 0.3.0-rc.3 is the verified baseline; newer 0.3.x releases may change these seams.

## Tools

| Tool | Visible to | Purpose |
|---|---|---|
| `spawn_swarm` | Root agents while Swarm mode is on | Launch 2–`maxMembers` members from a template, collect ordered conclusions, and return a broadcast board digest plus optional synthesis. |
| `swarm_board_post` | Active swarm members only | Post a broadcast or private finding, question, request, blocker, progress note, or decision. |
| `swarm_board_read` | Active swarm members only | Read the board with incremental `since`, `kind`, `from`, `to`, and `mine` filters. |
| `swarm_wait` | Active swarm members only | Wait for a private post/@mention, any post, or a named member; returns early when a watched member is terminal. |

Every tool is registered in an `AgentToolRegistry` and exposed only to the Agents allowed to call it. Only a live root Session Agent sees `spawn_swarm`, and only while Swarm mode is on for its Session; active swarm members see only the three board tools; unrelated agents, ordinary subagents, and resumed non-member children see none.

### `spawn_swarm`

`prompt_template` must contain `{{item}}`; each item replaces the placeholder and must produce a distinct filled prompt. Items may be plain strings or objects with `task`, optional `name`, optional `agent_preset`, optional `max_turns`, and either `role` or `provider` + `model` + optional `reasoning_effort`. An item route replaces the call-level route for that item, and an item `max_turns` replaces the call-level `max_turns`. Between 2 and `maxMembers` items are accepted.

Members run concurrently up to `maxConcurrentMembers`. The plugin also retries a start rejected with `ACTIVATION_LIMIT_REACHED` as the host subagent tree releases capacity, so a batch larger than the global subagent limit queues instead of failing; cancelling a queued member marks it `aborted` without recording a start. Only final member conclusions, the broadcast board digest, and an optional synthesis report return to the orchestrator; each conclusion is capped by `maxConclusionChars` and marked when truncated, and the rendered result, conclusions, synthesis report, digest, and error text are bounded by `maxOutputChars` and `maxSynthesisChars`. A failed or aborted member is isolated; when no member completes (all failed or aborted), the tool fails with `SWARM_ALL_FAILED` and skips synthesis.

Each member receives a durable initial task containing the swarm id, position, roster (roles, models, task excerpts), board workflow, and its filled prompt. While Swarm mode is on for a root Session and `systemPromptEnabled` is true, the root agent's system prompt carries a short `swarm:policy` section noting that `spawn_swarm` is available, the current member and concurrency limits, and when to delegate instead of working serially; member prompts and board tool results remain ordinary logged child-session content.

### Member turn limit

`max_turns` (call-level, item-level, or the configured `memberMaxTurns`) bounds model steps per member. The plugin observes the member Session's `step/start` events and, once a member exceeds its limit, disposes that member's activation and reports it as `failed` with `stopReason: "max_turns"` while other members continue normally. Limits must be integers between 1 and 1000; omit to leave a member unlimited. The count includes the step that exceeds the limit, so a limit of 1 permits one model step and stops the member when a second step starts.

### Routing and presets

- Omit route fields to inherit the parent agent model. `defaultRole` applies when a member omits role and no explicit route is given.
- `role` resolves through an installed `@snnh/dsh-role-config` Host service (`ctx.modelRoles`). Missing role-config or an unknown role fails before any member starts.
- Explicit `provider` + `model` follows the host `subagentModelSelection` policy: while selection is disabled, only the parent route is allowed; while enabled, the live allowlist authorizes the route.
- `agent_preset` selects a DSH agent preset for members (default is the plugin `agentPreset`, otherwise the parent composition) when the configured subagent provider supports `agentPreset`, does not inherit the parent context, and the `agent-presets` service is mounted.
- `maxDepth` selects the delegation depth limit (default inherits the host subagent default; `provider-managed` leaves it to the provider) and requires a provider with `depthLimit` when a numeric limit applies.
- `reasoning_effort` requires an explicit `provider` + `model` route and is preflighted through the live LLM runtime; a missing LLM service fails before any member starts.

### Coordination board

Each swarm gets one durable board record in the `swarm_board` storage domain (`boards` table, schema-validated by zod). The roster records each member name, preset, role, provider/model, task excerpt, and lifecycle state. Posts have an id, 1-based sequence offset, timestamp, author, kind, optional recipient, priority, and optional `replyTo`.

- **Visibility:** broadcasts are visible to all members; a private post (`to=<member>`) is visible only to its sender and recipient. You always see your own posts and broadcasts.
- **Lifecycle audit:** the board also keeps an append-only `audit` trail: one `roster` entry when the board is created, then `started`, `completed`, `failed`, or `aborted` entries for each member. Member reads, waits, and the orchestrator digest ignore audit entries.
- **Mentions:** `@<member>` matches an exact roster name not embedded in a longer identifier, so `@reader-2` does not mention `reader`.
- **Priority section:** when more than `boardAggregateThreshold` visible posts match a read, older broadcasts are aggregated by member and kind while older private posts and @mentions to the viewer stay verbatim in the priority section (up to `boardPriorityPosts`; further old private/@mention entries are aggregated with a `[priority]` prefix instead of disappearing). The complete rendered read, including the roster header, priority section, entries, and aggregated section, fits within `boardMaxBytes`; recent entries are also capped by `boardRecentPosts`, and the aggregated section by `boardAggregateBytes`.
- **Digest privacy:** the board digest returned with `spawn_swarm` includes broadcasts only; private posts never enter the orchestrator digest. Decisions and blockers are pinned and the last broadcasts are included; the whole digest fits within `boardDigestBytes`.
- **Reply visibility:** `replyTo` may reference only a post visible to the caller (a broadcast, a post addressed to the caller, or the caller's own post); hidden and missing ids return the same argument error. Replying to a private post without an explicit `to` keeps the reply private to the same pair.
- **Direct delivery:** pass `direct: true` with `to=<member>` to also deliver the post text to that running member's inbox as a steer message; delivery failures are reported in the post receipt without failing the post.
- **Durability:** writes use the storage-domain write chain and fail loudly rather than silently dropping posts. `SWARM_BOARD_WRITE_FAILED` reports write failures, `SWARM_BOARD_NOT_FOUND` a missing board, `SWARM_BOARD_UNAVAILABLE` a closed or unavailable domain/storage, and `SWARM_BOARD_QUARANTINED` a storage domain isolated after an unknown backend state (the original cause is preserved). The board survives plugin reload and storage reopen.

### Waiting

`swarm_wait` waits on board changes through in-process notifications (no file watching or polling loop). Default waits up to `defaultWaitTimeoutSeconds` for private posts or @mentions addressed to the caller; `from=<member>` waits for that member and returns `terminal` early once the member completed, failed, or aborted without new posts; `any` wakes on any other member post. `timeoutSeconds` is capped at `maxWaitTimeoutSeconds`. Pass `since` from an earlier read or wait; omitting it starts at the current board end. Returned hits are bounded by `boardWaitPosts` and `boardWaitMaxBytes`. Cancellation rejects with an `AbortError` (`ABORTED`). Waiting consumes no extra LLM turns but still occupies the member subagent slot.

### Synthesis

Pass `synthesize: {}` (or route fields) to run no-tool LLM synthesis after all members finish. The call receives the task template, member conclusions, and the broadcast board digest, and is asked to produce Key findings / Disagreements / Risks / Decisions / Todos attributed to members and models. Its route uses the synthesize role/provider/model fields (following the same policy) or the parent route when omitted. When a reply stops at the output limit, `synthesize.max_turns` (1–1000, default 1) continues it, appending the continuation prompt until the reply completes or the call limit is reached; token usage and the number of calls are returned with the synthesis outcome and shown in the Web UI. The report is capped by `maxSynthesisChars` and marked when truncated. Synthesis failure returns the raw conclusions plus a visible failed synthesis note; it does not fail the swarm. Cancellation still aborts the tool.

## Web UI

The browser half registers through the package `./client` export when the web app bundle is composed.

- **Session mode switch** in the root Session model menu (alongside the other session options). Like the Agent Teams option, the menu row shows the saved or default Swarm state from the `swarm` Session projection and opens a settings pane with a labelled switch and description that toggles through the Host `/swarm on|off` command, reporting failures in the menu. Child Sessions hide the row and pane.
- **Session panel Swarm section** (after Shared tasks, before Background jobs, also shown on the collapsed island). Each Swarm board appears as an activity row with live member and post counts; expanding a row shows the roster with statuses, task excerpts, live model-step and tool-call counts, the latest board posts with kind/priority/private tags, the synthesis report or failure (including running state, call count, and token usage), a copy-report action, a transcript link per member, the lifecycle audit, and a collapsible board digest. A corrupt projection shows a failure row instead of breaking the panel.
- **Swarm Conversation tab:** a dedicated main-view tab lists every board of the current Session with members, live progress, posts, synthesis usage, copied reports, transcript links, and the audit trail.
- **Plugins configuration page:** the Swarm row on the Plugins page exposes live settings for concurrent members (`maxConcurrentMembers`, 1–64), maximum members (`maxMembers`, 2–64), default member turns (`memberMaxTurns`, 1–1000 or unset), synthesis, and the system prompt section. Saving writes the volatile configuration; the running plugin updates limits, tool descriptions, and system-prompt guidance immediately without reloading.
- **Chat tool cards.** `spawn_swarm` renders a compact row with member success/failure/aborted counts (preparing, running, stopped, error, and empty states fall back to localized summaries), and an expandable body with the synthesis report, call count and token usage, copy-report action, member conclusions with step/tool progress, prompts, and digest; `swarm_board_post`, `swarm_board_read`, and `swarm_wait` render compact rows with their recorded arguments, localized outcome summaries, and output. All component styles ship as compiled CSS Modules through the client module `meta` stylesheet channel. A failed or interrupted call stays inspectable through the standard inspect action.
- **`/swarm` command receipts.** Command runs are logged as `command/run` + `command/done` (with `recordInput: false` because the mode record owns the payload); `/swarm` accepts `on`, `off`, or `status`.

Session mode is stored as `plugin:swarm/mode` on the root Session log. Only the root Session Agent is offered `spawn_swarm` while the mode is on; ordinary subagents and existing Sessions follow `defaultEnabled` for the root. The `/swarm` command is optional: it is registered when the deployment composes `@deepseek-ai/dsh-commands`. Without that service the projection still records mode changes written by other plugins or commands, but the model-menu pane reports that `/swarm` is unavailable.

## Configuration

Defaults come from the plugin Config schema; direct `apply()` validates the same bounds and fails with `SWARM_CONFIG_INVALID`.

| Field | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Mount the Host plugin and register its tools, projection, and `/swarm` command while true. |
| `defaultEnabled` | `true` | Per-Session Swarm mode used when a Session has no saved `plugin:swarm/mode` record. |
| `provider` | `spawn` | Registered local continuable subagent provider used for members. |
| `maxMembers` | `16` | Maximum items in one `spawn_swarm` call (2–64). Editable live. |
| `maxConcurrentMembers` | `4` | Maximum members launched at once per call (1–64); overflow waits for capacity. Editable live. |
| `maxPostChars` | `500` | Maximum characters kept from a board post (1–4000). |
| `maxConclusionChars` | `64000` | Maximum characters kept from one member conclusion (1–1000000). |
| `memberMaxTurns` | unset | Default maximum model steps per member (1–1000); unset leaves no limit. Editable live. |
| `defaultWaitTimeoutSeconds` | `120` | Default `swarm_wait` timeout in seconds (1–3600). |
| `maxWaitTimeoutSeconds` | `300` | Cap for `swarm_wait` timeouts in seconds (1–3600); must be at least the default. |
| `boardRecentPosts` | `50` | Recent visible entries kept before older ones are aggregated (1–500). |
| `boardMaxBytes` | `8192` | Serialized entry byte budget for one read (256–1048576). |
| `boardWaitPosts` | `50` | Maximum matching entries returned by one `swarm_wait` (1–500). |
| `boardWaitMaxBytes` | `8192` | Byte budget for the rendered `swarm_wait` result (256–1048576). |
| `boardAggregateThreshold` | `80` | Visible matching post count above which older entries are aggregated. |
| `boardAggregateBytes` | `4096` | Byte budget for the aggregated old-broadcast section. |
| `boardPriorityPosts` | `20` | Maximum old private/@mention entries kept verbatim in the priority section (0–500); older ones join the aggregated section. |
| `boardDigestPinned` | `5` | Maximum decisions and maximum blockers pinned in the digest (0–100). |
| `boardDigestTail` | `3` | Maximum recent broadcasts in the digest (0–100). |
| `boardDigestBytes` | `4096` | Total byte budget for the broadcast board digest (256–1048576). |
| `digestEntryChars` | `120` | Maximum characters per digest and aggregation entry (20–2000). |
| `taskExcerptChars` | `80` | Maximum characters of each member task shown in the roster (16–2000). |
| `defaultRole` | unset | Default role id for members when no role or explicit route is given. |
| `agentPreset` | unset | Default DSH agent preset for members; omitted joins the parent composition. |
| `maxDepth` | unset | Delegation depth limit for members: non-negative integer, `provider-managed`, or unset to inherit the host default. |
| `maxOutputChars` | `16000` | Character budget for the rendered `spawn_swarm` result, conclusions, digest, and presentation metadata (256–1000000). |
| `maxSynthesisChars` | `32000` | Maximum characters kept from the synthesis report (1–1000000). |
| `synthesisEnabled` | `true` | Allow `spawn_swarm` to request the optional synthesis round. |
| `systemPromptEnabled` | `true` | Add the Swarm guidance section to the root agent system prompt while Swarm mode is on. Editable live. |

## Known limitations

- **Process-local live state:** board records and the `swarm` projection fold persist, but active swarm membership, per-Agent tool scoping, and capacity waiters exist only in the running Host process. A Host restart interrupts active members; resumed non-member children do not regain board tools.
- **Mode change baseline:** `/swarm` changes the mode record but does not grant capabilities beyond the provider and preset policy already configured. `spawn_swarm` is offered only to the root Session Agent; turning Swarm off removes it and blocks new calls while already-running members keep their board tools until they settle.
- **Turn limit granularity:** `max_turns` counts model steps (`step/start`) and stops a member after the step that exceeds the limit starts; a single long-running model call is not interrupted mid-request.
- **Provider support:** members require a local continuable provider. Explicit routes require `agentOptions` support, presets require `agentPreset` support without `inheritsParentContext`, and numeric `maxDepth` limits require `depthLimit` support on the configured provider; unsupported combinations fail before any member starts.
- **Single-record boards:** one swarm board is one storage record. Very large boards pay full-record write cost; configure aggregation limits and keep posts concise.
- **Private posts stay logged in child sessions:** the coordinator digest and Web UI show board posts from the root Session projection, but members' own tool calls and results remain in their session logs as required for model-visible history. Private-post visibility filtering applies to member board tool reads, not to the root Session projection shown in the local UI.
- **No cross-swarm board:** each `spawn_swarm` call has its own board and roster.

## Development

```sh
DSH_CHECKOUT=/path/to/deepseek-harness npm run link:dev
npm run typecheck
npm test
npm run build
```

`npm run build` compiles the Host and Client faces and bundles the browser half into `lib/client.js`. Built `lib/` artifacts are committed and published. License: MIT.
