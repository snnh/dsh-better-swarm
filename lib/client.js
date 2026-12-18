window.__ModuleLoader__.load({
	id: "@snnh/dsh-better-swarm",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react_jsx_runtime = require("react/jsx-runtime");
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		//#region lib/client/locales.js
		/** Swarm Client copy in English and Chinese. @module @snnh/dsh-better-swarm/client/locales */
		const NS = "swarm";
		const en = {
			"mode.label": "Better Swarm",
			"mode.on": "On",
			"mode.off": "Off",
			"mode.pending": "Saving…",
			"mode.failed": "Could not change Swarm mode: {message}",
			"mode.unavailable": "The /swarm command is not available in this session.",
			"mode.commandFailed": "The /swarm command failed.",
			"mode.description": "When on, agents in this session can start parallel swarms and coordinate on a shared board.",
			"activity.title": "Better Swarm",
			"activity.item": "Swarm {id} · {summary}",
			"activity.progress": "{done}/{total} done",
			"activity.activeCount": "{count} active",
			"activity.failedCount": "{count} failed",
			"activity.abortedCount": "{count} aborted",
			"activity.failure": "Swarm projection failed: {message}",
			"activity.members": "Members",
			"activity.posts": "Board posts",
			"activity.noPosts": "No board posts yet.",
			"activity.morePosts": "{count} earlier posts omitted",
			"activity.synthesis": "Synthesis",
			"activity.synthesisFailed": "Synthesis failed: {message}",
			"activity.synthesisTruncated": "Report truncated for display",
			"activity.noReport": "No report returned",
			"activity.unknownError": "unknown error",
			"activity.digest": "Board digest",
			"activity.privateTo": "private to {name}",
			"activity.task": "Task: {task}",
			"activity.postsCount": "Board posts: {count}",
			"activity.status.queued": "queued",
			"activity.status.started": "running",
			"activity.status.completed": "done",
			"activity.status.failed": "failed",
			"activity.status.aborted": "aborted",
			"activity.status.unknown": "unknown",
			"activity.kind.finding": "finding",
			"activity.kind.question": "question",
			"activity.kind.request": "request",
			"activity.kind.blocker": "blocker",
			"activity.kind.progress": "progress",
			"activity.kind.decision": "decision",
			"activity.priorityHigh": "urgent",
			"time.locale": "en",
			"tool.title": "Better Swarm",
			"tool.preparing": "Preparing swarm…",
			"tool.running": "{count} members running",
			"tool.state.running": "Running",
			"tool.summary": "{total} members · {succeeded} succeeded · {failed} failed",
			"tool.aborted": "{count} aborted",
			"tool.failed": "Swarm failed",
			"tool.stopped": "Swarm stopped",
			"tool.empty": "No output",
			"tool.items": "Items",
			"tool.members": "Members",
			"tool.synthesis": "Synthesis",
			"tool.synthesisFailed": "Synthesis failed",
			"tool.synthesisTruncated": "Report truncated at the output limit",
			"tool.noReport": "No report returned",
			"tool.digest": "Board digest",
			"tool.output": "Output",
			"tool.inspect": "Inspect",
			"tool.noConclusion": "(no final text)",
			"tool.truncated": "truncated",
			"tool.noMembers": "No member results",
			"board.post.title": "Post to swarm board",
			"board.post.summary": "Posted {id} to swarm board",
			"board.post.running": "Posting to swarm board…",
			"board.read.title": "Read swarm board",
			"board.read.summary": "Swarm board read",
			"board.read.running": "Reading swarm board…",
			"board.wait.title": "Wait for swarm",
			"board.wait.summary": "Waiting for teammates",
			"board.wait.running": "Waiting for swarm activity…",
			"board.wait.from": "from {name}",
			"board.wait.any": "any teammate",
			"board.wait.timeout": "Timed out",
			"board.wait.terminal": "Watched member finished",
			"board.wait.hit": "Received swarm activity",
			"board.inspect": "Inspect",
			"board.noOutput": "No board output",
			"board.state.preparing": "Preparing",
			"board.state.running": "Running",
			"board.state.failed": "Failed",
			"board.state.stopped": "Stopped"
		};
		/** Chinese Swarm Client copy. */
		const zh = {
			"mode.label": "Swarm 并行子代理",
			"mode.on": "已开启",
			"mode.off": "已关闭",
			"mode.pending": "保存中…",
			"mode.failed": "无法切换 Swarm 模式：{message}",
			"mode.unavailable": "当前会话无法使用 /swarm 命令。",
			"mode.commandFailed": "/swarm 命令执行失败。",
			"mode.description": "开启后，本会话中的智能体可以启动并行 Swarm 并通过共享协作板协调。",
			"activity.title": "Better Swarm 协作",
			"activity.item": "Swarm {id} · {summary}",
			"activity.progress": "{done}/{total} 完成",
			"activity.activeCount": "{count} 进行中",
			"activity.failedCount": "{count} 失败",
			"activity.abortedCount": "{count} 已中止",
			"activity.failure": "Swarm 投影失败：{message}",
			"activity.members": "成员",
			"activity.posts": "协作板帖子",
			"activity.noPosts": "协作板暂无帖子。",
			"activity.morePosts": "另有 {count} 条更早帖子未显示",
			"activity.synthesis": "合成报告",
			"activity.synthesisFailed": "合成失败：{message}",
			"activity.synthesisTruncated": "报告过长，仅展示节选",
			"activity.noReport": "未返回报告",
			"activity.unknownError": "未知错误",
			"activity.digest": "协作板摘要",
			"activity.privateTo": "私聊 {name}",
			"activity.task": "任务：{task}",
			"activity.postsCount": "协作板帖子：{count}",
			"activity.status.queued": "排队中",
			"activity.status.started": "运行中",
			"activity.status.completed": "完成",
			"activity.status.failed": "失败",
			"activity.status.aborted": "已中止",
			"activity.status.unknown": "未知",
			"activity.kind.finding": "发现",
			"activity.kind.question": "问题",
			"activity.kind.request": "请求",
			"activity.kind.blocker": "阻塞",
			"activity.kind.progress": "进度",
			"activity.kind.decision": "决策",
			"activity.priorityHigh": "紧急",
			"time.locale": "zh-CN",
			"tool.title": "Better Swarm 并行子代理",
			"tool.preparing": "正在准备 Swarm…",
			"tool.running": "{count} 个成员运行中",
			"tool.state.running": "运行中",
			"tool.summary": "{total} 个成员 · 成功 {succeeded} · 失败 {failed}",
			"tool.aborted": "{count} 已中止",
			"tool.failed": "Swarm 失败",
			"tool.stopped": "Swarm 已停止",
			"tool.empty": "暂无输出",
			"tool.items": "任务项",
			"tool.members": "成员",
			"tool.synthesis": "合成报告",
			"tool.synthesisFailed": "合成失败",
			"tool.synthesisTruncated": "报告在输出上限处被截断",
			"tool.noReport": "未返回报告",
			"tool.digest": "协作板摘要",
			"tool.output": "输出",
			"tool.inspect": "查看记录",
			"tool.noConclusion": "（无最终文本）",
			"tool.truncated": "已截断",
			"tool.noMembers": "暂无成员结果",
			"board.post.title": "发布到 Swarm 协作板",
			"board.post.summary": "已发布 {id} 到 Swarm 协作板",
			"board.post.running": "正在发布到 Swarm 协作板…",
			"board.read.title": "读取 Swarm 协作板",
			"board.read.summary": "读取 Swarm 协作板",
			"board.read.running": "正在读取 Swarm 协作板…",
			"board.wait.title": "等待 Swarm 消息",
			"board.wait.summary": "等待队友消息",
			"board.wait.running": "正在等待 Swarm 活动…",
			"board.wait.from": "来自 {name}",
			"board.wait.any": "任意队友",
			"board.wait.timeout": "等待超时",
			"board.wait.terminal": "目标成员已结束",
			"board.wait.hit": "收到 Swarm 活动",
			"board.inspect": "查看记录",
			"board.noOutput": "暂无协作板输出",
			"board.state.preparing": "准备中",
			"board.state.running": "运行中",
			"board.state.failed": "失败",
			"board.state.stopped": "已停止"
		};
		//#endregion
		//#region lib/client/swarm-activities.js
		/** Short display id for one swarm. */
		function shortSwarmId(id) {
			return id.startsWith("sw-") && id.length > 3 ? id.slice(3) : id;
		}
		/** Truncate a display string with a single ellipsis. */
		function clipText(text, limit) {
			return text.length > limit ? `${text.slice(0, Math.max(0, limit - 1))}…` : text;
		}
		const statusKeys = {
			queued: "activity.status.queued",
			started: "activity.status.started",
			completed: "activity.status.completed",
			failed: "activity.status.failed",
			aborted: "activity.status.aborted"
		};
		/** Localized member status label; unknown persisted statuses fall back to localized "unknown". */
		function memberStatusLabel(status, t) {
			const key = statusKeys[status];
			return key === void 0 ? t("activity.status.unknown") : t(key);
		}
		const kindKeys = {
			finding: "activity.kind.finding",
			question: "activity.kind.question",
			request: "activity.kind.request",
			blocker: "activity.kind.blocker",
			progress: "activity.kind.progress",
			decision: "activity.kind.decision"
		};
		/** Localized post kind label. */
		function postKindLabel(kind, t) {
			const key = kindKeys[kind];
			return key === void 0 ? kind : t(key);
		}
		function countStatus(board, status) {
			return board.members.filter((member) => member.status === status).length;
		}
		/** Derive one board activity status from member states and its ending. */
		function boardActivityStatus(board) {
			if (countStatus(board, "queued") + countStatus(board, "started") > 0) return "running";
			const completed = countStatus(board, "completed");
			const failed = countStatus(board, "failed");
			const aborted = countStatus(board, "aborted");
			if (failed > 0 && completed === 0) return "failed";
			if (aborted > 0 && completed === 0) return "canceled";
			if (completed > 0) return "done";
			if (board.outcome === "failed") return "failed";
			if (board.outcome === "aborted") return "canceled";
			if (board.endedAt !== void 0) return "done";
			return "inactive";
		}
		/** Build one localized summary fragment for a board. */
		function boardSummary(board, t) {
			const total = board.members.length;
			const completed = countStatus(board, "completed");
			const active = countStatus(board, "queued") + countStatus(board, "started");
			const failed = countStatus(board, "failed");
			const aborted = countStatus(board, "aborted");
			const parts = [t("activity.progress", {
				done: completed,
				total
			})];
			if (active > 0) parts.push(t("activity.activeCount", { count: active }));
			if (failed > 0) parts.push(t("activity.failedCount", { count: failed }));
			if (aborted > 0) parts.push(t("activity.abortedCount", { count: aborted }));
			return parts.join(" · ");
		}
		/**
		* Project one Session's Swarm view into Session panel activity items.
		* @param view - client projection value, or undefined when not yet loaded.
		* @param t - Swarm locale translator.
		* @returns one item per board plus an optional projection-failure item.
		*/
		function swarmActivities(view, t) {
			if (view === void 0) return [];
			const items = [];
			const boards = [...view.swarms].reverse();
			for (const board of boards) {
				const text = t("activity.item", {
					id: shortSwarmId(board.id),
					summary: boardSummary(board, t)
				});
				const status = boardActivityStatus(board);
				const active = status === "running";
				const description = [];
				const firstTask = board.members[0]?.taskExcerpt;
				if (firstTask !== void 0 && firstTask.length > 0) description.push(t("activity.task", { task: clipText(firstTask, 120) }));
				description.push(t("activity.postsCount", { count: board.posts.length }));
				if (board.synthesis !== void 0) description.push(board.synthesis.status === "completed" ? t("activity.synthesis") : t("activity.synthesisFailed", { message: clipText(board.synthesis.error ?? t("activity.unknownError"), 120) }));
				items.push({
					id: board.id,
					status,
					text,
					time: active ? void 0 : board.endedAt ?? board.updatedAt,
					action: { kind: "expand" },
					weight: active ? 2 : 0,
					details: {
						title: text,
						description
					}
				});
			}
			if (view.failure !== void 0) {
				const message = t("activity.failure", { message: clipText(view.failure, 200) });
				items.push({
					id: "__swarm_failure__",
					status: "attention",
					text: message,
					time: null,
					action: { kind: "expand" },
					weight: 3,
					details: { title: message }
				});
			}
			return items;
		}
		//#endregion
		//#region lib/client/card-model.js
		function recordOf(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
		}
		function optionalString(record, key) {
			const value = record[key];
			return typeof value === "string" && value.length > 0 ? value : void 0;
		}
		/**
		* Parse raw spawn_swarm tool arguments; returns undefined while incomplete or malformed.
		* @param raw - raw JSON call arguments.
		* @returns normalized template and items when valid.
		*/
		function parseSwarmArgs(raw) {
			if (raw === void 0 || raw.length === 0) return void 0;
			let value;
			try {
				value = JSON.parse(raw);
			} catch (_incompleteArgs) {
				return;
			}
			const record = recordOf(value);
			if (record === void 0 || typeof record.prompt_template !== "string" || !Array.isArray(record.items)) return void 0;
			const items = [];
			for (const rawItem of record.items) {
				if (typeof rawItem === "string") {
					items.push({ task: rawItem });
					continue;
				}
				const item = recordOf(rawItem);
				if (item === void 0 || typeof item.task !== "string") return void 0;
				const name = optionalString(item, "name");
				const role = optionalString(item, "role");
				const agentPreset = optionalString(item, "agent_preset");
				const provider = optionalString(item, "provider");
				const model = optionalString(item, "model");
				items.push({
					task: item.task,
					...name === void 0 ? {} : { name },
					...role === void 0 ? {} : { role },
					...agentPreset === void 0 ? {} : { agentPreset },
					...provider === void 0 ? {} : { provider },
					...model === void 0 ? {} : { model }
				});
			}
			return {
				template: record.prompt_template,
				items
			};
		}
		function parseMember(value) {
			const record = recordOf(value);
			if (record === void 0) return void 0;
			if (typeof record.index !== "number" || typeof record.name !== "string") return void 0;
			if (record.status !== "completed" && record.status !== "failed" && record.status !== "aborted") return void 0;
			if (typeof record.provider !== "string" || typeof record.model !== "string") return void 0;
			const role = optionalString(record, "role");
			const error = optionalString(record, "error");
			const conclusion = optionalString(record, "conclusion");
			const conclusionTruncated = record.conclusionTruncated === true;
			return {
				index: record.index,
				name: record.name,
				status: record.status,
				...role === void 0 ? {} : { role },
				provider: record.provider,
				model: record.model,
				...error === void 0 ? {} : { error },
				...conclusion === void 0 ? {} : { conclusion },
				...conclusionTruncated ? { conclusionTruncated: true } : {}
			};
		}
		function parseSynthesis(value) {
			const record = recordOf(value);
			if (record === void 0) return void 0;
			if (record.status !== "completed" && record.status !== "failed") return void 0;
			if (typeof record.provider !== "string" || typeof record.model !== "string") return void 0;
			const report = optionalString(record, "report");
			const error = optionalString(record, "error");
			const role = optionalString(record, "role");
			return {
				status: record.status,
				...report === void 0 ? {} : { report },
				...record.truncated === true ? { truncated: true } : {},
				...error === void 0 ? {} : { error },
				...role === void 0 ? {} : { role },
				provider: record.provider,
				model: record.model
			};
		}
		/**
		* Parse persisted spawn_swarm result metadata; malformed metadata falls back to generic output.
		* @param meta - unvalidated tool-result metadata.
		* @returns normalized result metadata when valid.
		*/
		function parseSwarmMeta(meta) {
			const record = recordOf(meta);
			if (record === void 0 || record.version !== 1 || typeof record.swarmId !== "string") return void 0;
			if (typeof record.total !== "number" || typeof record.succeeded !== "number" || typeof record.failed !== "number" || typeof record.aborted !== "number") return void 0;
			if (!Array.isArray(record.members)) return void 0;
			const members = [];
			for (const rawMember of record.members) {
				const member = parseMember(rawMember);
				if (member === void 0) return void 0;
				members.push(member);
			}
			const boardDigest = optionalString(record, "boardDigest");
			const synthesis = record.synthesis === void 0 ? void 0 : parseSynthesis(record.synthesis);
			if (record.synthesis !== void 0 && synthesis === void 0) return void 0;
			return {
				swarmId: record.swarmId,
				total: record.total,
				succeeded: record.succeeded,
				failed: record.failed,
				aborted: record.aborted,
				members,
				...boardDigest === void 0 ? {} : { boardDigest },
				...synthesis === void 0 ? {} : { synthesis }
			};
		}
		/**
		* Whether persisted result metadata marks a settled call as stopped.
		* @param meta - unvalidated tool-result metadata.
		* @returns true when metadata carries a boolean `stopped: true` flag.
		*/
		function isStoppedMeta(meta) {
			return typeof meta === "object" && meta !== null && !Array.isArray(meta) && meta.stopped === true;
		}
		/**
		* Flatten a settled tool result's content blocks to display text: text blocks
		* verbatim and other blocks as pretty JSON. Empty failure content falls back
		* to the structured error's `name: code` line.
		* @param block - a running or settled tool call block.
		* @returns flattened text, or null when the block is unsettled or has no content.
		*/
		function resultText(block) {
			if (!("kind" in block)) return null;
			const parts = [];
			for (const item of block.content) parts.push(item.type === "text" ? item.text : JSON.stringify(item, null, 2));
			if (parts.length === 0 && block.error !== void 0) parts.push(`${block.error.name}: ${block.error.code}`);
			const text = parts.reduce((joined, part, index) => joined + (index === 0 || joined.endsWith("\n") ? "" : "\n") + part, "");
			return text.length > 0 ? text : null;
		}
		/**
		* Return the first line of a display string.
		* @param text - display text.
		* @returns text up to the first newline.
		*/
		function firstLine(text) {
			const newline = text.indexOf("\n");
			return newline === -1 ? text : text.slice(0, newline);
		}
		//#endregion
		//#region \0swarm-css:/share/work/deepseek-harness/.owc/repos/dsh-better-swarm/src/client/SwarmBoardToolRow.module.css.mjs
		var SwarmBoardToolRow_module_css_default = {
			"args": "eezjCG_args",
			"body": "eezjCG_body",
			"card": "eezjCG_card",
			"dot": "eezjCG_dot",
			"muted": "eezjCG_muted",
			"pre": "eezjCG_pre",
			"summary": "eezjCG_summary",
			"visuallyHidden": "eezjCG_visuallyHidden"
		};
		//#endregion
		//#region lib/client/SwarmBoardToolRow.js
		/** Compact chat rows for member-only Swarm board tools. @module @snnh/dsh-better-swarm/client/SwarmBoardToolRow */
		const BOARD_ICON = (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconAgentsOutlineRegular, { size: 14 });
		/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
		const noop$1 = () => void 0;
		function titleFor(toolName, t) {
			if (toolName === "swarm_board_post") return t("board.post.title");
			if (toolName === "swarm_board_read") return t("board.read.title");
			return t("board.wait.title");
		}
		function runningSummary(toolName, t) {
			if (toolName === "swarm_board_post") return t("board.post.running");
			if (toolName === "swarm_board_read") return t("board.read.running");
			return t("board.wait.running");
		}
		function stateStatus$1(state, t) {
			if (state === "preparing") return t("board.state.preparing");
			if (state === "running") return t("board.state.running");
			if (state === "error") return t("board.state.failed");
			if (state === "stopped") return t("board.state.stopped");
			return "";
		}
		function settledSummary(toolName, state, output, t) {
			if (output !== null) {
				const line = firstLine(output);
				if (toolName === "swarm_board_post") {
					const match = /^posted (\S+)/.exec(line);
					if (match?.[1] !== void 0) return t("board.post.summary", { id: match[1] });
				}
				if (toolName === "swarm_wait") {
					if (line.startsWith("(timeout)")) return t("board.wait.timeout");
					if (line.startsWith("(terminal)")) return t("board.wait.terminal");
					if (line.startsWith("(offset=")) return t("board.wait.summary");
					return t("board.wait.hit");
				}
				if (toolName === "swarm_board_read" && (line.startsWith("(board is empty)") || line.startsWith("(no new entries"))) return t("board.read.summary");
				return clipText(line, 160);
			}
			if (state === "error") return t("board.state.failed");
			if (state === "stopped") return t("board.state.stopped");
			return t("board.noOutput");
		}
		function argsText(toolName, block, t) {
			if (toolName === "swarm_board_post") {
				const text = block.args.text("text") ?? "";
				const kind = block.args.text("kind");
				const to = block.args.text("to");
				const priority = block.args.text("priority");
				const parts = [kind === void 0 ? "" : postKindLabel(kind, t), clipText(text, 240)];
				if (to !== void 0 && to.length > 0) parts.push(t("activity.privateTo", { name: to }));
				if (priority === "high") parts.push(t("activity.priorityHigh"));
				return parts.filter((part) => part.length > 0).join(" · ");
			}
			if (toolName === "swarm_wait") {
				const parts = [];
				const from = block.args.text("from");
				if (from !== void 0 && from.length > 0) parts.push(t("board.wait.from", { name: from }));
				if (block.args.value("any") === true) parts.push(t("board.wait.any"));
				const since = block.args.value("since");
				if (since !== void 0) parts.push(`since=${String(since)}`);
				const timeoutSeconds = block.args.value("timeoutSeconds");
				if (timeoutSeconds !== void 0) parts.push(`timeoutSeconds=${String(timeoutSeconds)}`);
				return parts.join(" · ");
			}
			const fields = [];
			const push = (label, value) => {
				if (value !== void 0) fields.push(`${label}=${String(value)}`);
			};
			push("since", block.args.value("since"));
			const kind = block.args.text("kind");
			if (kind !== void 0) fields.push(postKindLabel(kind, t));
			push("from", block.args.text("from"));
			push("to", block.args.text("to"));
			push("mine", block.args.value("mine"));
			return fields.join(" · ");
		}
		/** Render one Swarm board tool call with a compact summary and recorded output. */
		function SwarmBoardToolRow(props) {
			const t = props.t;
			if (props.phase === "preparing") return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmBoardToolRow_module_css_default.card,
				"data-inspect-scope": true,
				"data-tool": props.toolName,
				"data-state": "preparing",
				children: [(0, react_jsx_runtime.jsx)("span", {
					className: SwarmBoardToolRow_module_css_default.visuallyHidden,
					children: stateStatus$1("preparing", t)
				}), (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: BOARD_ICON,
					title: titleFor(props.toolName, t),
					open: false,
					expandable: false,
					onToggle: noop$1,
					running: true,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: SwarmBoardToolRow_module_css_default.dot,
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: SwarmBoardToolRow_module_css_default.summary,
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: runningSummary(props.toolName, t) })
					})] })
				})]
			});
			return (0, react_jsx_runtime.jsx)(StartedBoardToolRow, { ...props });
		}
		function StartedBoardToolRow({ toolName, block, inspect, t }) {
			const [open, setOpen] = (0, react.useState)(false);
			const toggle = (0, react.useCallback)(() => {
				setOpen((value) => !value);
			}, []);
			const state = !("kind" in block) ? "running" : block.error?.code === "interrupted" ? "stopped" : block.isError || isStoppedMeta(block.meta) ? "error" : "ok";
			const output = resultText(block);
			const summary = state === "running" ? runningSummary(toolName, t) : settledSummary(toolName, state, output, t);
			const args = argsText(toolName, block, t);
			const title = titleFor(toolName, t);
			const status = stateStatus$1(state, t);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmBoardToolRow_module_css_default.card,
				"data-inspect-scope": true,
				"data-tool": toolName,
				"data-state": state,
				children: [status.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
					className: SwarmBoardToolRow_module_css_default.visuallyHidden,
					children: status
				}) : null, (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: BOARD_ICON,
					title,
					running: state === "running",
					open,
					expandable: true,
					expandOnRowClick: true,
					keepContentWhenOpen: true,
					onToggle: toggle,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: SwarmBoardToolRow_module_css_default.dot,
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: SwarmBoardToolRow_module_css_default.summary,
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: summary })
					})] }),
					children: (0, react_jsx_runtime.jsxs)("div", {
						className: SwarmBoardToolRow_module_css_default.body,
						"data-swarm-board-body": "",
						children: [
							args.length > 0 ? (0, react_jsx_runtime.jsx)("p", {
								className: SwarmBoardToolRow_module_css_default.args,
								children: args
							}) : null,
							output !== null ? (0, react_jsx_runtime.jsx)("pre", {
								className: SwarmBoardToolRow_module_css_default.pre,
								"data-error": state === "error" ? "" : void 0,
								children: output
							}) : (0, react_jsx_runtime.jsx)("p", {
								className: SwarmBoardToolRow_module_css_default.muted,
								children: t("board.noOutput")
							}),
							inspect !== void 0 ? (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.InspectButton, {
								label: t("board.inspect"),
								onClick: inspect
							}) : null
						]
					})
				})]
			});
		}
		//#endregion
		//#region \0swarm-css:/share/work/deepseek-harness/.owc/repos/dsh-better-swarm/src/client/SwarmModeToggle.module.css.mjs
		var SwarmModeToggle_module_css_default = {
			"chevron": "miiHfa_chevron",
			"description": "miiHfa_description",
			"label": "miiHfa_label",
			"pane": "miiHfa_pane",
			"row": "miiHfa_row",
			"state": "miiHfa_state",
			"summary": "miiHfa_summary",
			"summaryLabel": "miiHfa_summaryLabel",
			"toggle": "miiHfa_toggle"
		};
		//#endregion
		//#region lib/client/SwarmModeToggle.js
		/** Session model-menu summary and settings pane for Swarm mode. @module @snnh/dsh-better-swarm/client/SwarmModeToggle */
		/**
		* Show the saved Swarm state and open its settings without changing the mode.
		* @param props - Session projection, pane navigation, and locale.
		* @returns the summary row for a root Session.
		*/
		function SwarmModeToggle(props) {
			const addressedChild = props.useSession((snapshot) => snapshot.subagent !== null);
			const listedChild = props.useSessions((state) => state.byId[props.sessionId]?.origin === "subagent");
			if (addressedChild || listedChild) return null;
			return (0, react_jsx_runtime.jsx)(RootSwarmModeSummary, { ...props });
		}
		function RootSwarmModeSummary({ useProjection, locked, openPane, t }) {
			const view = useProjection("swarm");
			if (view === void 0) return null;
			return (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				role: "menuitem",
				className: SwarmModeToggle_module_css_default.summary,
				"data-model-menu-pane": "swarm",
				disabled: locked,
				onClick: () => {
					openPane({
						key: "swarm",
						title: t("mode.label")
					});
				},
				children: [
					(0, react_jsx_runtime.jsx)("span", {
						className: SwarmModeToggle_module_css_default.summaryLabel,
						children: t("mode.label")
					}),
					(0, react_jsx_runtime.jsx)("span", {
						className: SwarmModeToggle_module_css_default.state,
						children: t(view.mode ? "mode.on" : "mode.off")
					}),
					(0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronRightOutlineRegular, {
						className: SwarmModeToggle_module_css_default.chevron,
						"aria-hidden": "true"
					})
				]
			});
		}
		/**
		* Present the explanation and persisted Swarm switch for a root Session.
		* @param props - Session projections, mode operations, menu dismissal, and locale.
		* @returns the settings pane content when its projection is available.
		*/
		function SwarmModePane(props) {
			const addressedChild = props.useSession((snapshot) => snapshot.subagent !== null);
			const listedChild = props.useSessions((state) => state.byId[props.sessionId]?.origin === "subagent");
			if (addressedChild || listedChild) return null;
			return (0, react_jsx_runtime.jsx)(RootSwarmModePane, { ...props });
		}
		function RootSwarmModePane({ useProjection, locked, reportFailure, selectSwarmMode, t }) {
			const view = useProjection("swarm");
			const [pending, setPending] = (0, react.useState)(false);
			const descriptionId = (0, react.useId)();
			const select = (0, react.useCallback)((next) => {
				if (locked || pending) return;
				setPending(true);
				selectSwarmMode(next).then((failure) => {
					if (failure !== null) reportFailure(t("mode.failed", { message: failure }));
				}, (error) => {
					reportFailure(t("mode.failed", { message: error instanceof Error ? error.message : String(error) }));
				}).finally(() => {
					setPending(false);
				});
			}, [
				locked,
				pending,
				reportFailure,
				selectSwarmMode,
				t
			]);
			if (view === void 0) return null;
			const enabled = view.mode;
			return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmModeToggle_module_css_default.pane,
				children: [(0, react_jsx_runtime.jsxs)("div", {
					className: SwarmModeToggle_module_css_default.row,
					children: [
						(0, react_jsx_runtime.jsx)("span", {
							className: SwarmModeToggle_module_css_default.label,
							children: t("mode.label")
						}),
						(0, react_jsx_runtime.jsx)("span", {
							className: SwarmModeToggle_module_css_default.state,
							"aria-live": "polite",
							children: pending ? t("mode.pending") : t(enabled ? "mode.on" : "mode.off")
						}),
						(0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Switch, {
							className: SwarmModeToggle_module_css_default.toggle,
							checked: enabled,
							disabled: locked || pending,
							label: t("mode.label"),
							onChange: select,
							autoFocus: true,
							describedBy: descriptionId
						})
					]
				}), (0, react_jsx_runtime.jsx)("p", {
					id: descriptionId,
					className: SwarmModeToggle_module_css_default.description,
					children: t("mode.description")
				})]
			});
		}
		//#endregion
		//#region \0swarm-css:/share/work/deepseek-harness/.owc/repos/dsh-better-swarm/src/client/SwarmPanel.module.css.mjs
		var SwarmPanel_module_css_default = {
			"details": "d4fGRa_details",
			"empty": "d4fGRa_empty",
			"failure": "d4fGRa_failure",
			"heading": "d4fGRa_heading",
			"member": "d4fGRa_member",
			"memberHead": "d4fGRa_memberHead",
			"name": "d4fGRa_name",
			"panel": "d4fGRa_panel",
			"post": "d4fGRa_post",
			"postFrom": "d4fGRa_postFrom",
			"postKind": "d4fGRa_postKind",
			"postMeta": "d4fGRa_postMeta",
			"postText": "d4fGRa_postText",
			"pre": "d4fGRa_pre",
			"private": "d4fGRa_private",
			"reason": "d4fGRa_reason",
			"section": "d4fGRa_section",
			"status": "d4fGRa_status",
			"summary": "d4fGRa_summary",
			"tags": "d4fGRa_tags",
			"task": "d4fGRa_task",
			"visuallyHidden": "d4fGRa_visuallyHidden"
		};
		//#endregion
		//#region lib/client/SwarmPanel.js
		const MAX_PREVIEW_CHARS = 2e3;
		const MAX_POST_CHARS = 2e3;
		function timeLabel(ts, t) {
			const date = new Date(ts);
			if (Number.isNaN(date.getTime())) return ts;
			return new Intl.DateTimeFormat(t("time.locale"), {
				year: "numeric",
				month: "2-digit",
				day: "2-digit",
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
				hour12: false
			}).format(date);
		}
		function MemberRow({ member, t }) {
			const tags = [
				member.preset,
				member.role,
				`${member.provider}/${member.model}`
			].filter((part) => part !== void 0 && part.length > 0);
			const statusValue = [
				"queued",
				"started",
				"completed",
				"failed",
				"aborted"
			].includes(member.status) ? member.status : "unknown";
			return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmPanel_module_css_default.member,
				"data-swarm-member": member.name,
				children: [
					(0, react_jsx_runtime.jsxs)("div", {
						className: SwarmPanel_module_css_default.memberHead,
						children: [
							(0, react_jsx_runtime.jsx)("span", {
								className: SwarmPanel_module_css_default.name,
								children: `${member.index}. ${member.name}`
							}),
							(0, react_jsx_runtime.jsx)("span", {
								className: SwarmPanel_module_css_default.status,
								"data-status": statusValue,
								children: memberStatusLabel(member.status, t)
							}),
							tags.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
								className: SwarmPanel_module_css_default.tags,
								children: tags.join(" · ")
							}) : null
						]
					}),
					(0, react_jsx_runtime.jsx)("span", {
						className: SwarmPanel_module_css_default.task,
						children: clipText(member.taskExcerpt, 200)
					}),
					member.reason !== void 0 && member.reason.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
						className: SwarmPanel_module_css_default.reason,
						children: clipText(member.reason, 300)
					}) : null
				]
			});
		}
		function PostRow({ post, t }) {
			const time = timeLabel(post.ts, t);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmPanel_module_css_default.post,
				"data-kind": post.kind,
				"data-swarm-post": post.id,
				children: [(0, react_jsx_runtime.jsxs)("div", {
					className: SwarmPanel_module_css_default.postMeta,
					children: [
						(0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.postFrom,
							children: post.from
						}),
						(0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.postKind,
							children: postKindLabel(post.kind, t)
						}),
						post.to !== void 0 ? (0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.private,
							children: t("activity.privateTo", { name: post.to })
						}) : null,
						post.priority === "high" ? (0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.private,
							children: t("activity.priorityHigh")
						}) : null,
						(0, react_jsx_runtime.jsx)("span", { children: post.replyTo === void 0 ? time : `↳ ${post.replyTo} · ${time}` })
					]
				}), (0, react_jsx_runtime.jsx)("span", {
					className: SwarmPanel_module_css_default.postText,
					children: clipText(post.text, MAX_POST_CHARS)
				})]
			});
		}
		function BoardDetails({ board, t }) {
			const recent = board.posts.slice(-10);
			const omitted = board.posts.length - recent.length;
			const synthesis = board.synthesis;
			const report = synthesis?.report;
			return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmPanel_module_css_default.panel,
				"data-swarm-board": board.id,
				children: [
					(0, react_jsx_runtime.jsxs)("section", {
						className: SwarmPanel_module_css_default.section,
						children: [(0, react_jsx_runtime.jsx)("div", {
							className: SwarmPanel_module_css_default.heading,
							children: t("activity.members")
						}), board.members.map((member) => (0, react_jsx_runtime.jsx)(MemberRow, {
							member,
							t
						}, member.name))]
					}),
					(0, react_jsx_runtime.jsxs)("section", {
						className: SwarmPanel_module_css_default.section,
						children: [
							(0, react_jsx_runtime.jsx)("div", {
								className: SwarmPanel_module_css_default.heading,
								children: `${t("activity.posts")} · ${board.posts.length}`
							}),
							omitted > 0 ? (0, react_jsx_runtime.jsx)("span", {
								className: SwarmPanel_module_css_default.summary,
								children: t("activity.morePosts", { count: omitted })
							}) : null,
							recent.length === 0 ? (0, react_jsx_runtime.jsx)("span", {
								className: SwarmPanel_module_css_default.empty,
								children: t("activity.noPosts")
							}) : null,
							recent.map((post) => (0, react_jsx_runtime.jsx)(PostRow, {
								post,
								t
							}, post.id))
						]
					}),
					synthesis !== void 0 ? (0, react_jsx_runtime.jsxs)("section", {
						className: SwarmPanel_module_css_default.section,
						children: [(0, react_jsx_runtime.jsx)("div", {
							className: SwarmPanel_module_css_default.heading,
							children: t("activity.synthesis")
						}), synthesis.status === "completed" && report !== void 0 ? (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("pre", {
							className: SwarmPanel_module_css_default.pre,
							children: clipText(report, MAX_PREVIEW_CHARS)
						}), synthesis.truncated === true || report.length > MAX_PREVIEW_CHARS ? (0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.summary,
							children: t("activity.synthesisTruncated")
						}) : null] }) : synthesis.status === "failed" ? (0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.failure,
							children: t("activity.synthesisFailed", { message: clipText(synthesis.error ?? t("activity.unknownError"), 300) })
						}) : (0, react_jsx_runtime.jsx)("span", {
							className: SwarmPanel_module_css_default.empty,
							children: t("activity.noReport")
						})]
					}) : null,
					board.digest !== void 0 ? (0, react_jsx_runtime.jsxs)("details", {
						className: SwarmPanel_module_css_default.details,
						children: [(0, react_jsx_runtime.jsx)("summary", { children: t("activity.digest") }), (0, react_jsx_runtime.jsx)("pre", {
							className: SwarmPanel_module_css_default.pre,
							children: clipText(board.digest, MAX_PREVIEW_CHARS)
						})]
					}) : null
				]
			});
		}
		/** Render the expanded Swarm board or projection failure. */
		function SwarmActivityContent({ itemId, useProjection, t }) {
			const view = useProjection("swarm");
			if (view === void 0) return null;
			if (itemId === "__swarm_failure__") {
				if (view.failure === void 0) return null;
				return (0, react_jsx_runtime.jsx)("div", {
					className: SwarmPanel_module_css_default.panel,
					"data-swarm-failure": "",
					children: (0, react_jsx_runtime.jsx)("span", {
						className: SwarmPanel_module_css_default.failure,
						children: t("activity.failure", { message: view.failure })
					})
				});
			}
			const board = view.swarms.find((candidate) => candidate.id === itemId);
			if (board === void 0) return null;
			return (0, react_jsx_runtime.jsx)(BoardDetails, {
				board,
				t
			});
		}
		/** Small Swarm glyph used by the Session panel and island. */
		function SwarmActivityIcon() {
			return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconAgentsOutlineRegular, { size: 16 });
		}
		//#endregion
		//#region \0swarm-css:/share/work/deepseek-harness/.owc/repos/dsh-better-swarm/src/client/SwarmToolCard.module.css.mjs
		var SwarmToolCard_module_css_default = {
			"body": "UiS2WW_body",
			"card": "UiS2WW_card",
			"dot": "UiS2WW_dot",
			"errorText": "UiS2WW_errorText",
			"heading": "UiS2WW_heading",
			"item": "UiS2WW_item",
			"itemHead": "UiS2WW_itemHead",
			"muted": "UiS2WW_muted",
			"name": "UiS2WW_name",
			"pre": "UiS2WW_pre",
			"section": "UiS2WW_section",
			"status": "UiS2WW_status",
			"summary": "UiS2WW_summary",
			"tags": "UiS2WW_tags",
			"task": "UiS2WW_task",
			"text": "UiS2WW_text",
			"visuallyHidden": "UiS2WW_visuallyHidden",
			"warnText": "UiS2WW_warnText"
		};
		//#endregion
		//#region lib/client/SwarmToolCard.js
		/** Chat tool card for spawn_swarm. @module @snnh/dsh-better-swarm/client/SwarmToolCard */
		const SWARM_ICON = (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconAgentsOutlineRegular, { size: 14 });
		/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
		const noop = () => void 0;
		function memberTags(member) {
			return [member.role, `${member.provider}/${member.model}`].filter((part) => part !== void 0 && part.length > 0);
		}
		function stateStatus(state, t) {
			switch (state) {
				case "preparing": return t("tool.preparing");
				case "running": return t("tool.state.running");
				case "error": return t("tool.failed");
				case "stopped": return t("tool.stopped");
				default: return null;
			}
		}
		function summaryFor(meta, args, state, output, t) {
			if (meta !== void 0) {
				const base = t("tool.summary", {
					total: meta.total,
					succeeded: meta.succeeded,
					failed: meta.failed
				});
				return meta.aborted > 0 ? `${base} · ${t("tool.aborted", { count: meta.aborted })}` : base;
			}
			if (state === "running") {
				const count = args?.items.length ?? 0;
				return count > 0 ? t("tool.running", { count }) : t("tool.preparing");
			}
			if (state === "error") return output !== null ? clipText(firstLine(output), 160) : t("tool.failed");
			if (state === "stopped") return t("tool.stopped");
			if (output !== null) return clipText(firstLine(output), 160);
			return t("tool.empty");
		}
		function bodyFallback(state, t) {
			if (state === "error") return t("tool.failed");
			if (state === "stopped") return t("tool.stopped");
			if (state === "ok") return t("tool.empty");
			return t("tool.preparing");
		}
		/** Render one spawn_swarm tool call as a compact row with an expandable member report. */
		function SwarmToolCard(props) {
			const t = props.t;
			if (props.phase === "preparing") return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmToolCard_module_css_default.card,
				"data-inspect-scope": true,
				"data-tool": "spawn_swarm",
				"data-state": "preparing",
				children: [(0, react_jsx_runtime.jsx)("span", {
					className: SwarmToolCard_module_css_default.visuallyHidden,
					children: t("tool.preparing")
				}), (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: SWARM_ICON,
					title: t("tool.title"),
					open: false,
					expandable: false,
					onToggle: noop,
					running: true,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.dot,
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.summary,
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: t("tool.preparing") })
					})] })
				})]
			});
			return (0, react_jsx_runtime.jsx)(StartedSwarmToolCard, { ...props });
		}
		function StartedSwarmToolCard({ block, inspect, t }) {
			const [open, setOpen] = (0, react.useState)(false);
			const toggle = (0, react.useCallback)(() => {
				setOpen((value) => !value);
			}, []);
			const settled = "kind" in block;
			const args = parseSwarmArgs(settled ? block.call?.argsRaw : block.argsRaw);
			const meta = settled ? parseSwarmMeta(block.meta) : void 0;
			const output = resultText(block);
			const state = !settled ? "running" : block.error?.code === "interrupted" ? "stopped" : block.isError || isStoppedMeta(block.meta) ? "error" : "ok";
			const summary = summaryFor(meta, args, state, output, t);
			const summaryText = state === "error" && output !== null && meta === void 0 ? firstLine(output) : summary;
			const status = stateStatus(state, t);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: SwarmToolCard_module_css_default.card,
				"data-inspect-scope": true,
				"data-tool": "spawn_swarm",
				"data-state": state,
				children: [status !== null ? (0, react_jsx_runtime.jsx)("span", {
					className: SwarmToolCard_module_css_default.visuallyHidden,
					children: status
				}) : null, (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: SWARM_ICON,
					title: t("tool.title"),
					running: state === "running",
					open,
					expandable: true,
					expandOnRowClick: true,
					keepContentWhenOpen: true,
					onToggle: toggle,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.dot,
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.summary,
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: summaryText })
					})] }),
					children: (0, react_jsx_runtime.jsxs)("div", {
						className: SwarmToolCard_module_css_default.body,
						"data-swarm-card-body": "",
						children: [(0, react_jsx_runtime.jsx)(CardBody, {
							meta,
							args,
							state,
							output,
							t
						}), inspect !== void 0 ? (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.InspectButton, {
							label: t("tool.inspect"),
							onClick: inspect
						}) : null]
					})
				})]
			});
		}
		function CardBody(props) {
			const { meta, args, state, output, t } = props;
			const sections = [];
			if (meta !== void 0) {
				if (meta.synthesis !== void 0) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: SwarmToolCard_module_css_default.section,
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: SwarmToolCard_module_css_default.heading,
						children: t("tool.synthesis")
					}), meta.synthesis.status === "completed" ? (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [meta.synthesis.report !== void 0 ? (0, react_jsx_runtime.jsx)("pre", {
						className: SwarmToolCard_module_css_default.pre,
						children: meta.synthesis.report
					}) : (0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.muted,
						children: t("tool.noReport")
					}), meta.synthesis.truncated === true ? (0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.muted,
						children: t("tool.synthesisTruncated")
					}) : null] }) : (0, react_jsx_runtime.jsx)("span", {
						className: SwarmToolCard_module_css_default.errorText,
						children: meta.synthesis.error === void 0 ? t("tool.synthesisFailed") : `${t("tool.synthesisFailed")}: ${meta.synthesis.error}`
					})]
				}, "synthesis"));
				sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: SwarmToolCard_module_css_default.section,
					children: [
						(0, react_jsx_runtime.jsx)("div", {
							className: SwarmToolCard_module_css_default.heading,
							children: t("tool.members")
						}),
						meta.members.length === 0 ? (0, react_jsx_runtime.jsx)("span", {
							className: SwarmToolCard_module_css_default.muted,
							children: t("tool.noMembers")
						}) : null,
						meta.members.map((member) => {
							const task = args?.items[member.index - 1]?.task;
							const tags = memberTags(member);
							const statusValue = [
								"completed",
								"failed",
								"aborted"
							].includes(member.status) ? member.status : "unknown";
							return (0, react_jsx_runtime.jsxs)("div", {
								className: SwarmToolCard_module_css_default.item,
								children: [
									(0, react_jsx_runtime.jsxs)("div", {
										className: SwarmToolCard_module_css_default.itemHead,
										children: [
											(0, react_jsx_runtime.jsx)("span", {
												className: SwarmToolCard_module_css_default.name,
												children: `[${member.index}/${meta.total}] ${member.name}`
											}),
											(0, react_jsx_runtime.jsx)("span", {
												className: SwarmToolCard_module_css_default.status,
												"data-status": statusValue,
												children: memberStatusLabel(member.status, t)
											}),
											tags.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
												className: SwarmToolCard_module_css_default.tags,
												children: tags.join(" · ")
											}) : null
										]
									}),
									task !== void 0 && task.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
										className: SwarmToolCard_module_css_default.task,
										children: clipText(task, 240)
									}) : null,
									member.status === "completed" ? (0, react_jsx_runtime.jsxs)("span", {
										className: SwarmToolCard_module_css_default.text,
										children: [member.conclusion ?? t("tool.noConclusion"), member.conclusionTruncated === true ? ` (${t("tool.truncated")})` : ""]
									}) : (0, react_jsx_runtime.jsx)("span", {
										className: SwarmToolCard_module_css_default.errorText,
										children: member.error ?? memberStatusLabel(member.status, t)
									})
								]
							}, `${member.index}:${member.name}`);
						})
					]
				}, "members"));
				if (meta.boardDigest !== void 0) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: SwarmToolCard_module_css_default.section,
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: SwarmToolCard_module_css_default.heading,
						children: t("tool.digest")
					}), (0, react_jsx_runtime.jsx)("pre", {
						className: SwarmToolCard_module_css_default.pre,
						children: meta.boardDigest
					})]
				}, "digest"));
			} else {
				if (args !== void 0 && args.items.length > 0) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: SwarmToolCard_module_css_default.section,
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: SwarmToolCard_module_css_default.heading,
						children: t("tool.items")
					}), args.items.map((item, index) => {
						const tags = [
							item.role,
							item.provider !== void 0 && item.model !== void 0 ? `${item.provider}/${item.model}` : void 0,
							item.agentPreset
						].filter((part) => part !== void 0 && part.length > 0);
						return (0, react_jsx_runtime.jsxs)("div", {
							className: SwarmToolCard_module_css_default.item,
							children: [(0, react_jsx_runtime.jsxs)("div", {
								className: SwarmToolCard_module_css_default.itemHead,
								children: [(0, react_jsx_runtime.jsx)("span", {
									className: SwarmToolCard_module_css_default.name,
									children: item.name ?? `#${index + 1}`
								}), tags.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
									className: SwarmToolCard_module_css_default.tags,
									children: tags.join(" · ")
								}) : null]
							}), (0, react_jsx_runtime.jsx)("span", {
								className: SwarmToolCard_module_css_default.task,
								children: item.task
							})]
						}, `${index}:${item.task}`);
					})]
				}, "items"));
				if (output !== null) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: SwarmToolCard_module_css_default.section,
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: SwarmToolCard_module_css_default.heading,
						children: t("tool.output")
					}), (0, react_jsx_runtime.jsx)("pre", {
						className: SwarmToolCard_module_css_default.pre,
						"data-error": state === "error" ? "" : void 0,
						children: output
					})]
				}, "output"));
			}
			if (sections.length === 0) return (0, react_jsx_runtime.jsx)("span", {
				className: SwarmToolCard_module_css_default.muted,
				children: bodyFallback(state, t)
			});
			return (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: sections });
		}
		//#endregion
		//#region lib/client/index.js
		/** Browser services required by the Swarm Client plugin. */
		const inject = ["slots", "locale"];
		/**
		* Mount the Swarm Client UI: model-menu switch and pane, Session panel activity, and tool cards.
		* @param ctx - browser plugin context with slots and locale services.
		*/
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "swarm: dictionaries");
			const t = ctx.locale.bind(NS);
			ctx.slots.inject("tool.call.toolview", function* () {
				yield ctx.slots.register({
					name: "tool.call.toolview",
					key: "spawn_swarm",
					locale: NS
				}, SwarmToolCard);
				yield ctx.slots.register({
					name: "tool.call.toolview",
					key: "swarm_board_post",
					locale: NS
				}, SwarmBoardToolRow);
				yield ctx.slots.register({
					name: "tool.call.toolview",
					key: "swarm_board_read",
					locale: NS
				}, SwarmBoardToolRow);
				yield ctx.slots.register({
					name: "tool.call.toolview",
					key: "swarm_wait",
					locale: NS
				}, SwarmBoardToolRow);
			});
			ctx.inject(["remote", "remote.commands"], (scope) => {
				const selectSwarmMode = async (sessionId, enabled) => {
					const result = await scope.remote.commands.execute(sessionId, `/swarm ${enabled ? "on" : "off"}`, []);
					if (!result.ok) return result.error.message;
					if (result.value === void 0) return t("mode.unavailable");
					if (result.value.result.kind === "error") return result.value.result.text ?? t("mode.commandFailed");
					return null;
				};
				scope.slots.inject("conversation.input.model.options", () => scope.slots.register({
					name: "conversation.input.model.options",
					id: "swarm",
					locale: NS
				}, SwarmModeToggle));
				scope.slots.inject("conversation.input.model.pane", () => scope.slots.register({
					name: "conversation.input.model.pane",
					key: "swarm",
					locale: NS,
					inject: (sessionId) => ({ selectSwarmMode: (enabled) => selectSwarmMode(sessionId, enabled) })
				}, SwarmModePane));
			});
			ctx.inject(["sessions", "sessionPanelActivities"], (scope) => {
				scope.effect(() => scope.sessionPanelActivities.register({
					id: "swarm",
					order: 260,
					showOnIsland: true,
					title: () => t("activity.title"),
					observe: (sessionId) => {
						let cachedView = scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.swarm;
						let cachedRevision = -1;
						let cached = [];
						return {
							getSnapshot: () => {
								const view = scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.swarm;
								const revision = ctx.locale.getSnapshot().revision;
								if (view !== cachedView || revision !== cachedRevision) {
									cachedView = view;
									cachedRevision = revision;
									cached = swarmActivities(view, t);
								}
								return cached;
							},
							subscribe: (listener) => {
								const offs = [scope.sessions.list.subscribe(listener), ctx.locale.subscribe(listener)];
								return () => {
									for (const off of offs) off();
								};
							}
						};
					}
				}), "swarm: activity");
				scope.slots.inject("conversation.session.panel.activity.icon", () => scope.slots.register({
					name: "conversation.session.panel.activity.icon",
					key: "swarm"
				}, SwarmActivityIcon));
				scope.slots.inject("conversation.session.panel.activity.item.content", () => scope.slots.register({
					name: "conversation.session.panel.activity.item.content",
					key: "swarm",
					locale: NS
				}, SwarmActivityContent));
			});
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
	meta: () => ({ stylesheets: {
		"src/client/SwarmBoardToolRow.module.css": { text: () => ".eezjCG_card{flex-direction:column;min-width:0;display:flex}.eezjCG_dot{background:var(--dsw-alias-label-secondary);border-radius:1px;flex:none;width:2px;height:2px;margin:0 8px}.eezjCG_summary{text-overflow:ellipsis;white-space:nowrap;min-width:0;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-secondary);flex:auto;overflow:hidden}.eezjCG_card[data-state=error] .eezjCG_summary{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary))}.eezjCG_card[data-state=stopped] .eezjCG_summary{color:color-mix(in srgb, var(--dsw-alias-state-warn-label) 60%, var(--dsw-alias-label-primary))}.eezjCG_body{flex-direction:column;gap:8px;min-width:0;margin:4px 0 6px 4px;display:flex}.eezjCG_args{color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;margin:0;font-size:12px;line-height:18px}.eezjCG_muted{color:var(--dsw-alias-label-secondary);margin:0;font-size:12px;line-height:18px}.eezjCG_pre{border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);max-height:240px;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-markdown-code-block-small);white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:8px 10px;overflow:auto}.eezjCG_pre[data-error]{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary))}.eezjCG_visuallyHidden{clip:rect(0 0 0 0);white-space:nowrap;width:1px;height:1px;position:absolute;overflow:hidden}" },
		"src/client/SwarmModeToggle.module.css": { text: () => ".miiHfa_summary{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:100%;height:34px;color:var(--dsw-alias-label-primary);text-align:start;cursor:pointer;background:0 0;border:0;align-items:center;gap:6px;padding:0 8px;font-family:inherit;font-size:13px;font-weight:400;line-height:20px;display:flex}.miiHfa_summary:disabled{opacity:.5;cursor:default}.miiHfa_summary:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}.miiHfa_summaryLabel{white-space:nowrap;text-overflow:ellipsis;flex:1;min-width:0;overflow:hidden}.miiHfa_state,.miiHfa_chevron{color:var(--dsw-alias-label-secondary);flex:none}.miiHfa_chevron{width:12px;height:12px}.miiHfa_pane{flex-direction:column;min-width:0;display:flex}.miiHfa_description{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;margin:0;padding:4px 8px;font-size:12px;line-height:18px}.miiHfa_row{box-sizing:border-box;border-radius:var(--dsw-radius-md);min-height:34px;color:var(--dsw-alias-label-primary);justify-content:space-between;align-items:center;gap:12px;padding:0 8px;font-size:13px;line-height:20px;display:flex}.miiHfa_label{overflow-wrap:anywhere;flex:1;min-width:0}.miiHfa_toggle{flex:none}@media (hover:hover){.miiHfa_summary:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover)}}" },
		"src/client/SwarmPanel.module.css": { text: () => ".d4fGRa_panel{box-sizing:border-box;min-width:0;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;flex-direction:column;gap:10px;padding:4px 6px 8px 30px;font-size:12px;line-height:18px;display:flex}.d4fGRa_section{flex-direction:column;gap:5px;min-width:0;display:flex}.d4fGRa_heading{color:var(--dsw-alias-label-secondary);text-transform:uppercase;letter-spacing:.04em;font-size:11px;font-weight:500;line-height:16px}.d4fGRa_member{box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);flex-direction:column;gap:1px;padding:5px 8px;display:flex}.d4fGRa_memberHead{flex-wrap:wrap;align-items:baseline;gap:6px;display:flex}.d4fGRa_name{color:var(--dsw-alias-label-primary);font-weight:500}.d4fGRa_tags{color:var(--dsw-alias-label-secondary);font-size:11px}.d4fGRa_status{corner-shape:round;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border-radius:999px;flex:none;padding:0 6px;font-size:11px;line-height:16px}.d4fGRa_status[data-status=completed]{color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 55%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)}.d4fGRa_status[data-status=started],.d4fGRa_status[data-status=queued]{color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 60%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent)}.d4fGRa_status[data-status=failed]{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 70%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent)}.d4fGRa_status[data-status=aborted],.d4fGRa_status[data-status=unknown]{color:color-mix(in srgb, var(--dsw-alias-state-warn-label) 60%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-warn-label) 12%, transparent)}.d4fGRa_task{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}.d4fGRa_reason{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary));font-size:11px;line-height:16px}.d4fGRa_post{border-left:2px solid var(--dsw-alias-border-l3);flex-direction:column;gap:1px;padding:5px 8px;display:flex}.d4fGRa_post[data-kind=decision]{border-left-color:var(--dsw-alias-state-business-primary)}.d4fGRa_post[data-kind=blocker]{border-left-color:var(--dsw-alias-state-error-primary)}.d4fGRa_post[data-kind=request],.d4fGRa_post[data-kind=question]{border-left-color:var(--dsw-alias-state-warn-primary)}.d4fGRa_postMeta{color:var(--dsw-alias-label-secondary);flex-wrap:wrap;align-items:baseline;gap:6px;font-size:11px;line-height:16px;display:flex}.d4fGRa_postFrom{color:var(--dsw-alias-label-primary);font-weight:500}.d4fGRa_postKind{color:var(--dsw-alias-label-secondary)}.d4fGRa_postText{color:var(--dsw-alias-label-secondary);white-space:pre-wrap;font-size:12px;line-height:18px}.d4fGRa_private{color:color-mix(in srgb, var(--dsw-alias-state-warn-label) 60%, var(--dsw-alias-label-primary))}.d4fGRa_empty{color:var(--dsw-alias-label-secondary);font-style:italic}.d4fGRa_pre{border-radius:var(--dsw-radius-md);background:var(--dsw-alias-markdown-code-block);max-height:260px;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-markdown-code-block-small);white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:8px 10px;overflow:auto}.d4fGRa_failure{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary))}.d4fGRa_summary{color:var(--dsw-alias-label-secondary);font-size:11px}.d4fGRa_details{min-width:0}.d4fGRa_details summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}.d4fGRa_details summary:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}.d4fGRa_visuallyHidden{clip:rect(0 0 0 0);white-space:nowrap;width:1px;height:1px;position:absolute;overflow:hidden}" },
		"src/client/SwarmToolCard.module.css": { text: () => ".UiS2WW_card{flex-direction:column;min-width:0;display:flex}.UiS2WW_dot{background:var(--dsw-alias-label-secondary);border-radius:1px;flex:none;width:2px;height:2px;margin:0 8px}.UiS2WW_summary{text-overflow:ellipsis;white-space:nowrap;min-width:0;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-secondary);flex:auto;overflow:hidden}.UiS2WW_card[data-state=error] .UiS2WW_summary{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary))}.UiS2WW_card[data-state=stopped] .UiS2WW_summary{color:color-mix(in srgb, var(--dsw-alias-state-warn-label) 60%, var(--dsw-alias-label-primary))}.UiS2WW_body{flex-direction:column;gap:8px;min-width:0;margin:4px 0 6px 4px;display:flex}.UiS2WW_section{box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);flex-direction:column;gap:6px;min-width:0;padding:9px 12px;display:flex}.UiS2WW_heading{color:var(--dsw-alias-label-secondary);text-transform:uppercase;letter-spacing:.04em;font-size:11px;font-weight:500;line-height:16px}.UiS2WW_text{color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;margin:0;font-size:12px;line-height:18px}.UiS2WW_pre{border-radius:var(--dsw-radius-md);background:var(--dsw-alias-markdown-code-block);max-height:260px;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-markdown-code-block-small);white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:8px 10px;overflow:auto}.UiS2WW_pre[data-error]{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary))}.UiS2WW_muted{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}.UiS2WW_item{flex-direction:column;gap:2px;min-width:0;display:flex}.UiS2WW_itemHead{flex-wrap:wrap;align-items:baseline;gap:6px;min-width:0;font-size:12px;line-height:18px;display:flex}.UiS2WW_name{color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;font-weight:500}.UiS2WW_tags{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;font-size:11px}.UiS2WW_task{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;font-size:11px;line-height:16px}.UiS2WW_status{corner-shape:round;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border-radius:999px;flex:none;padding:0 6px;font-size:11px;line-height:16px}.UiS2WW_status[data-status=completed]{color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 55%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)}.UiS2WW_status[data-status=started],.UiS2WW_status[data-status=queued]{color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 60%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent)}.UiS2WW_status[data-status=failed]{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 70%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent)}.UiS2WW_status[data-status=aborted],.UiS2WW_status[data-status=unknown]{color:color-mix(in srgb, var(--dsw-alias-state-warn-label) 60%, var(--dsw-alias-label-primary));background:color-mix(in srgb, var(--dsw-alias-state-warn-label) 12%, transparent)}.UiS2WW_errorText{color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary));white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:18px}.UiS2WW_warnText{color:color-mix(in srgb, var(--dsw-alias-state-warn-label) 60%, var(--dsw-alias-label-primary));white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:18px}.UiS2WW_visuallyHidden{clip:rect(0 0 0 0);white-space:nowrap;width:1px;height:1px;position:absolute;overflow:hidden}" }
	} })
});

//# sourceMappingURL=client.js.map