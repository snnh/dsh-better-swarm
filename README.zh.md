---
description: "面向 DeepSeek Harness 0.3 的并行子代理集群插件：耐久共享协作板、Web UI、等待、摘要与可选合成报告。"
---

# @snnh/dsh-better-swarm

面向 DeepSeek Harness 0.3 的 Host 与 Web Client 插件：用同一个提示词模板并行派生一组子代理，通过耐久的共享协作板互相协作，等待队友输入（不额外消耗 LLM 轮次），并可选地通过一次无工具合成调用合并结论。工具集合参考 Open Web Code 的 A4 Swarm 工作流，并适配 DSH 子代理、按 Agent 作用域注入工具、storageDomain 与角色/模型路由。浏览器端增加了会话面板的 Swarm 区域、Swarm 主区标签页、插件页的并发与行为实时配置页、模型菜单的 Swarm 开关、`/swarm` 命令回执和独立的聊天工具卡片。

## 安装

要求 DSH 0.3.x（基于 `0.3.0-rc.3` 开发与测试；peer 接受 `>=0.3.0-rc.1`）与 Node.js 24 及以上。

```sh
dsh plugin --profile <profile> add @snnh/dsh-better-swarm
```

源码开发时先用 `DSH_CHECKOUT=/path/to/deepseek-harness npm run link:dev` 关联依赖，然后通过 **Plugins > Add plugin**（或 `plugin_manager` 的 `install_bundle`）安装本地包目录。bundle patch 插入一行：

```yaml
- id: swarm
  name: '@snnh/dsh-better-swarm'
  config: {}
```

标准 `base` 组合已提供 `subagents`、`agents`、`tools`、`storage`、`storage-domain`、`sessionProjections` 与 `spawn` 子代理提供方。Web UI 通过包的 `./client` 导出在组合了 web app bundle 的 profile 中加载（`dsh.client.platform: web`）；无头组合只要挂载了 `dsh-commands`，仍然拥有工具、投影和 `/swarm` 命令。若改配其他子代理提供方，必须是本地 continuable 提供方。已验证基线为 DSH 0.3.0-rc.3；更新的 0.3.x 版本可能调整这些 seam。

## 工具

| 工具 | 可见范围 | 作用 |
|---|---|---|
| `spawn_swarm` | Swarm 模式开启时的根 Agent | 按模板启动 2–`maxMembers` 个成员，收集有序结论，并返回广播协作板摘要与可选合成。 |
| `swarm_board_post` | 仅活跃 swarm 成员 | 发布广播或私聊 findings、questions、requests、blockers、progress、decisions。 |
| `swarm_board_read` | 仅活跃 swarm 成员 | 读取协作板，支持增量 `since` 与 `kind`、`from`、`to`、`mine` 过滤。 |
| `swarm_wait` | 仅活跃 swarm 成员 | 等待发给自己的私聊/@提及、任意其他成员帖子，或指定成员；目标进入终态时提前返回。 |

每个工具都注册在 `AgentToolRegistry` 中，只对允许调用的 Agent 可见：只有存活的根会话 Agent 在会话 Swarm 模式开启时才能看到 `spawn_swarm`；活跃 swarm 成员只看到三个协作板工具；无关 Agent、普通子代理与恢复后的非成员子代理看不到任何 Swarm 工具。

### `spawn_swarm`

`prompt_template` 必须包含 `{{item}}`；每项替换占位符后必须得到互不相同的提示词。items 可以是字符串，也可以是包含 `task`、可选 `name`、可选 `agent_preset`、可选 `max_turns`，以及 `role` 或 `provider` + `model` + 可选 `reasoning_effort` 的对象。单项路由会整体替换调用级路由，单项 `max_turns` 会覆盖调用级 `max_turns`。接受 2 到 `maxMembers` 项。

成员按 `maxConcurrentMembers` 并发启动。若 Host 子代理树容量已满导致 `ACTIVATION_LIMIT_REACHED`，插件会在容量释放后重试，因此大批量只会排队而不会直接失败；排队期间取消成员会直接标记为 `aborted`，不会记录开始状态。返回给编排者的只有成员最终结论（受 `maxConclusionChars` 限制，截断会标注）、广播协作板摘要与可选合成报告；渲染输出、结论、合成报告、摘要与错误文本受 `maxOutputChars` 与 `maxSynthesisChars` 限制。单个成员失败或中止会被隔离；所有成员都未完成（全部失败或中止）时工具以 `SWARM_ALL_FAILED` 失败并跳过合成。

成员收到的耐久初始任务包含 swarm id、位置、成员表（角色、模型、任务摘要）、协作板工作流和填充后的提示词。当根会话开启 Swarm 模式且 `systemPromptEnabled` 为 true 时，根 Agent 的系统提示会加入简短的 `swarm:policy` 段，说明 `spawn_swarm` 可用、当前成员上限与并发上限，以及何时应委派而不是串行处理；成员初始任务与协作板工具结果仍是普通的已记录子会话内容。

### 成员轮数上限

`max_turns`（调用级、单项级或配置 `memberMaxTurns`）限制每个成员的模型步数。插件观察成员 Session 的 `step/start` 事件；成员超过上限后，插件释放该成员的 activation，并将其记录为 `failed` 且 `stopReason: "max_turns"`，其他成员继续正常执行。上限必须是 1–1000 的整数；省略则不限。计数包含触发超限的那一步，因此上限为 1 时允许执行 1 个模型步，在第二个模型步开始时停止该成员。

### 路由与预设

- 省略路由字段时继承父 Agent 模型；未指定路由且不是显式路由时，`defaultRole` 生效。
- `role` 通过已安装的 `@snnh/dsh-role-config` Host 服务（`ctx.modelRoles`）解析。未安装 role-config 或角色不存在时在启动任何成员前失败。
- 显式 `provider` + `model` 遵循 Host 的 `subagentModelSelection` 策略：未启用选择时只允许父路由，启用时按实时白名单授权。
- `agent_preset` 在配置的子代理提供方支持 `agentPreset`、不继承父上下文且挂载了 `agent-presets` 服务时，为成员选择 DSH Agent 预设（默认取插件 `agentPreset`，否则继承父组合）。
- `maxDepth` 选择委托深度上限（省略时继承 Host 子代理默认值，`provider-managed` 交由提供方管理）；数值生效时要求提供方支持 `depthLimit`。
- `reasoning_effort` 需要显式 `provider` + `model`，并通过 LLM 服务预先校验；缺少 LLM 服务时在启动任何成员前失败。

### 协作板

每次 swarm 在 `swarm_board` storage domain（`boards` 表，zod 校验）中拥有一个耐久记录。成员表记录名字、预设、角色、provider/model、任务摘要和生命周期状态；帖子记录 id、从 1 开始的序号偏移、时间戳、作者、kind、可选接收者、优先级和可选 `replyTo`。

- **可见性**：广播对所有成员可见；私聊（`to=<member>`）仅发送者与接收者可见；自己发的帖子始终可见。
- **生命周期审计**：协作板还会保存只追加的 `audit` 记录：创建时一条 `roster`，随后每个成员的 `started`、`completed`、`failed` 或 `aborted`。成员读取、等待与编排者摘要不包含审计条目。
- **@提及**：`@<member>` 只在完整成员名边界匹配，因此 `@reader-2` 不会提及 `reader`。
- **优先段**：一次读取匹配到超过 `boardAggregateThreshold` 条可见帖子时，旧广播按成员与 kind 聚合，旧私聊与发给查看者的 @提及保留原文进入优先段（至多 `boardPriorityPosts` 条；更早的私聊/@提及会带 `[priority]` 前缀并入聚合段，不会丢失）。完整读取结果（含成员表头、优先段、最近条目与聚合段）的渲染输出严格不超过 `boardMaxBytes`；最近条目也受 `boardRecentPosts` 限制，聚合段受 `boardAggregateBytes` 限制。
- **摘要隐私**：`spawn_swarm` 返回的摘要只包含广播，私聊永远不会进入编排者摘要；决策与阻塞项置顶，并带最近广播；整个摘要不超过 `boardDigestBytes`。
- **回复可见性**：`replyTo` 只能引用调用者可见的帖子（广播、发给调用者的帖子或调用者自己的帖子）；隐藏与不存在的 id 返回同一条参数错误。回复私聊且未显式指定 `to` 时，回复保持在同一对成员之间私密。
- **直接投递**：与 `to=<member>` 一起传入 `direct: true` 时，帖子正文还会作为 steer 消息投递到该运行中成员的收件箱；投递失败只写入帖子回执，不会让发帖失败。
- **耐久性**：写入走 storage-domain 写链，失败时明确报错而不是静默丢弃：写入失败为 `SWARM_BOARD_WRITE_FAILED`，协作板不存在为 `SWARM_BOARD_NOT_FOUND`，域/存储已关闭或不可用为 `SWARM_BOARD_UNAVAILABLE`，存储未知状态被隔离时为 `SWARM_BOARD_QUARANTINED`（保留原始 cause）。协作板可跨插件重载与存储重开持久化。

### 等待

`swarm_wait` 通过进程内通知等待协作板变化，不使用文件 watch 或轮询循环。默认最多等待 `defaultWaitTimeoutSeconds` 秒，接收发给调用者的私聊或 @提及；`from=<member>` 等待指定成员，并在该成员已 completed/failed/aborted 且没有新帖时提前返回 `terminal`；`any` 在任意其他成员发帖时唤醒。`timeoutSeconds` 上限为 `maxWaitTimeoutSeconds`。传入上次读取/等待得到的 `since`；省略时从当前协作板末尾开始。返回命中受 `boardWaitPosts` 与 `boardWaitMaxBytes` 限制。取消会以 `AbortError`（`ABORTED`）拒绝。等待不消耗额外 LLM 轮次，但仍占用成员子代理并发槽位。

### 合成

传入 `synthesize: {}`（或路由字段）会在所有成员结束后执行无工具 LLM 合成。输入包含任务模板、成员结论与广播协作板摘要，要求输出按成员与模型归因的 Key findings / Disagreements / Risks / Decisions / Todos。路由使用 synthesize 的 role/provider/model 字段（遵循相同策略），省略时使用父路由。回复在输出上限处停止时，`synthesize.max_turns`（1–1000，默认 1）会续写：追加续写提示直到回复完成或达到调用上限；token 用量与调用次数会随合成结果返回并显示在 Web UI 中。报告受 `maxSynthesisChars` 限制，截断会标注。合成失败会保留原始结论并显示失败说明，不会拖垮整次 swarm；取消仍会中止工具。

## Web UI

浏览器端在组合了 web app bundle 时通过包的 `./client` 导出注册。

- **会话模式开关**：根会话模型菜单中的选项（与其他会话选项同列）。与 Agent Teams 选项一致，菜单行显示 `swarm` 会话投影中的已保存或默认 Swarm 状态，点击后打开设置面板，用带标签、说明与键盘支持的开关通过 Host 的 `/swarm on|off` 命令切换，失败时在菜单中提示。子会话隐藏该行与面板。
- **会话面板 Swarm 区域**：位于 Shared tasks 之后、Background jobs 之前，在折叠的 island 中也显示。每个 Swarm 协作板作为一条活动行显示实时成员数与帖子数；展开后可看到带状态、任务摘要、实时模型步数与工具调用次数的成员表，带 kind/优先级/私聊标记的最新帖子，合成报告或失败说明（含运行中状态、调用次数与 token 用量）、复制报告按钮、每个成员的转录链接、生命周期审计，以及可折叠的协作板摘要。投影损坏时显示失败行，不影响面板其他部分。
- **Swarm 主区标签页**：主区域新增独立标签页，列出当前会话的全部协作板，展示成员、实时进度、帖子、合成用量、复制报告、转录链接与审计记录。
- **插件页配置页**：Plugins 页的 Swarm 行提供实时设置：同时运行子代理数（`maxConcurrentMembers`，1–64）、最大成员数（`maxMembers`，2–64）、成员默认最大轮数（`memberMaxTurns`，1–1000 或留空）、是否允许合成以及系统提示开关。保存后写入 volatile 配置，运行中的插件立即更新限额、工具说明与系统提示，无需重载。
- **聊天工具卡片**：`spawn_swarm` 显示紧凑行（成员成功/失败/中止统计，准备中、运行中、已停止、失败与空输出均有本地化兜底），展开后显示合成报告、调用次数与 token 用量、复制报告按钮、带步数/工具进度的成员结论、任务和摘要；`swarm_board_post`、`swarm_board_read`、`swarm_wait` 显示带记录参数、本地化结果摘要和输出的紧凑行。所有组件样式以编译后的 CSS Modules 通过客户端模块 `meta` 样式表通道注入。失败或中断的调用仍可通过标准 inspect 操作查看。
- **`/swarm` 命令回执**：命令以 `command/run` + `command/done` 记录（`recordInput: false`，因为模式记录本身保存了有效负载）；`/swarm` 接受 `on`、`off` 或 `status`。

会话模式保存在根会话日志的 `plugin:swarm/mode` 记录中。只有根会话 Agent 在该模式开启时才会被提供 `spawn_swarm`；普通子代理不提供，已有会话的根 Agent 默认取 `defaultEnabled`。`/swarm` 命令是可选的：组合了 `@deepseek-ai/dsh-commands` 时才会注册。没有该服务时，由其他插件或命令写入的模式变化仍会进入投影，但模型菜单面板会提示 `/swarm` 不可用。

## 配置

默认值来自插件 Config schema；直接调用 `apply()` 时校验相同边界并抛出 `SWARM_CONFIG_INVALID`。

| 字段 | 默认值 | 说明 |
|---|---|---|
| `enabled` | `true` | 为 true 时挂载 Host 插件并注册工具、投影与 `/swarm` 命令。 |
| `defaultEnabled` | `true` | 会话没有保存 `plugin:swarm/mode` 记录时使用的默认 Swarm 模式。 |
| `provider` | `spawn` | 成员使用的本地 continuable 子代理提供方。 |
| `maxMembers` | `16` | 单次 `spawn_swarm` 最大条目数（2–64），可实时修改。 |
| `maxConcurrentMembers` | `4` | 单次调用同时启动的成员上限（1–64），超出排队等待容量，可实时修改。 |
| `maxPostChars` | `500` | 单条协作板帖保留的最大字符数（1–4000）。 |
| `maxConclusionChars` | `64000` | 单个成员结论保留的最大字符数（1–1000000）。 |
| `memberMaxTurns` | 未设置 | 每个成员默认最大模型步数（1–1000）；未设置则不限制，可实时修改。 |
| `defaultWaitTimeoutSeconds` | `120` | `swarm_wait` 默认超时秒数（1–3600）。 |
| `maxWaitTimeoutSeconds` | `300` | `swarm_wait` 超时上限秒数（1–3600），不得小于默认值。 |
| `boardRecentPosts` | `50` | 聚合前保留的最近可见条目数（1–500）。 |
| `boardMaxBytes` | `8192` | 单次读取的条目序列化字节预算（256–1048576）。 |
| `boardWaitPosts` | `50` | 单次 `swarm_wait` 返回的最大匹配条目数（1–500）。 |
| `boardWaitMaxBytes` | `8192` | `swarm_wait` 渲染结果的字节预算（256–1048576）。 |
| `boardAggregateThreshold` | `80` | 匹配可见帖子超过该数量时聚合旧条目。 |
| `boardAggregateBytes` | `4096` | 旧广播聚合段的字节预算。 |
| `boardPriorityPosts` | `20` | 优先段中按原文保留的旧私聊/@提及条数上限（0–500）；更早的条目并入聚合段。 |
| `boardDigestPinned` | `5` | 摘要中决策与阻塞项各自置顶条数上限（0–100）。 |
| `boardDigestTail` | `3` | 摘要中最近广播条数上限（0–100）。 |
| `boardDigestBytes` | `4096` | 广播协作板摘要的总字节预算（256–1048576）。 |
| `digestEntryChars` | `120` | 摘要与聚合单条最大字符数（20–2000）。 |
| `taskExcerptChars` | `80` | 成员表中每个任务摘要最大字符数（16–2000）。 |
| `defaultRole` | 未设置 | 成员未给 role 或显式路由时使用的默认角色 id。 |
| `agentPreset` | 未设置 | 成员默认 DSH Agent 预设；省略则继承父组合。 |
| `maxDepth` | 未设置 | 成员委托深度上限：非负整数、`provider-managed`，或省略以继承 Host 默认值。 |
| `maxOutputChars` | `16000` | `spawn_swarm` 渲染结果、成员结论、摘要与展示元数据的字符预算（256–1000000）。 |
| `maxSynthesisChars` | `32000` | 合成报告保留的最大字符数（1–1000000）。 |
| `synthesisEnabled` | `true` | 是否允许 `spawn_swarm` 请求可选合成轮。 |
| `systemPromptEnabled` | `true` | 是否在根 Agent 系统提示中加入 Swarm 引导段（仅 Swarm 模式开启时），可实时修改。 |

## 已知限制

- **实时状态仅限当前进程**：协作板记录和 `swarm` 投影折叠会持久化，但活跃成员关系、按 Agent 的工具作用域与容量等待器只存在于当前 Host 进程。Host 重启会中断活跃成员；恢复后的非成员子代理不会重新获得协作板工具。
- **模式切换基线**：`/swarm` 只修改模式记录，不会授予超出已配置提供方与预设策略的能力。`spawn_swarm` 只提供给根会话 Agent；关闭 Swarm 会移除该工具并阻止新调用，而已经运行的成员在结束前仍保留协作板工具。
- **轮数上限粒度**：`max_turns` 统计模型步数（`step/start`），在超过上限的那一步开始后停止成员；单个长时间运行的模型请求不会被中途打断。
- **提供方能力**：成员需要本地 continuable 提供方；显式路由需要提供方支持 `agentOptions`，预设需要支持 `agentPreset` 且不继承父上下文，数值 `maxDepth` 需要提供方支持 `depthLimit`；不支持的组合会在启动任何成员前失败。
- **单记录协作板**：一次 swarm 的协作板是一个存储记录，超大协作板会产生整记录写开销；请合理设置聚合上限并保持帖子简洁。
- **私聊仍记录在子会话日志中**：编排者摘要和 Web UI 展示的是根会话投影中的协作板帖子，成员自己的工具调用与结果仍按模型可见历史要求保留在其会话日志中；私聊可见性过滤作用于成员的协作板工具读取，不作用于本地 UI 中的根会话投影。
- **无跨 swarm 协作板**：每次 `spawn_swarm` 调用拥有独立的协作板与成员表。

## 开发

```sh
DSH_CHECKOUT=/path/to/deepseek-harness npm run link:dev
npm run typecheck
npm test
npm run build
```

`npm run build` 会编译 Host 与 Client 两个 face，并将浏览器端打包到 `lib/client.js`。构建产物 `lib/` 随仓库提交并发布。许可证：MIT。
