window.__ModuleLoader__.load({
	id: "@snnh/dsh-swarm",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react_jsx_runtime = require("react/jsx-runtime");
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		//#region lib/client/locales.js
		/** Swarm Client copy in English and Chinese. @module @snnh/dsh-swarm/client/locales */
		const NS = "swarm";
		const en = {
			title: "Swarm",
			"mode.label": "Swarm",
			"mode.on": "On",
			"mode.off": "Off",
			"mode.pending": "Saving…",
			"mode.failed": "Could not change Swarm mode: {message}",
			"mode.description": "When on, agents in this session can start parallel swarms and coordinate on a shared board.",
			"activity.title": "Swarm",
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
			"activity.digest": "Board digest",
			"activity.privateTo": "private to {name}",
			"activity.task": "Task: {task}",
			"activity.postsCount": "Board posts: {count}",
			"activity.status.queued": "queued",
			"activity.status.started": "running",
			"activity.status.completed": "done",
			"activity.status.failed": "failed",
			"activity.status.aborted": "aborted",
			"activity.kind.finding": "finding",
			"activity.kind.question": "question",
			"activity.kind.request": "request",
			"activity.kind.blocker": "blocker",
			"activity.kind.progress": "progress",
			"activity.kind.decision": "decision",
			"activity.priorityHigh": "urgent",
			"tool.title": "Swarm",
			"tool.preparing": "Preparing swarm…",
			"tool.running": "{count} members running",
			"tool.summary": "{total} members · {succeeded} succeeded · {failed} failed",
			"tool.aborted": "{count} aborted",
			"tool.failed": "Swarm failed",
			"tool.items": "Items",
			"tool.members": "Members",
			"tool.synthesis": "Synthesis",
			"tool.synthesisFailed": "Synthesis failed",
			"tool.synthesisTruncated": "Report truncated at the output limit",
			"tool.digest": "Board digest",
			"tool.output": "Output",
			"tool.inspect": "Inspect",
			"tool.noConclusion": "(no final text)",
			"tool.truncated": "truncated",
			"tool.task": "Task",
			"tool.status.completed": "done",
			"tool.status.failed": "failed",
			"tool.status.aborted": "aborted",
			"tool.noMembers": "No member results",
			"board.post.title": "Post to swarm board",
			"board.post.summary": "Posted {id} to swarm board",
			"board.post.running": "Posting to swarm board…",
			"board.post.kind": "{kind}",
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
			"board.noOutput": "No board output"
		};
		/** Chinese Swarm Client copy. */
		const zh = {
			title: "Swarm",
			"mode.label": "Swarm 并行子代理",
			"mode.on": "已开启",
			"mode.off": "已关闭",
			"mode.pending": "保存中…",
			"mode.failed": "无法切换 Swarm 模式：{message}",
			"mode.description": "开启后，本会话中的智能体可以启动并行 Swarm 并通过共享协作板协调。",
			"activity.title": "Swarm 协作",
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
			"activity.digest": "协作板摘要",
			"activity.privateTo": "私聊 {name}",
			"activity.task": "任务：{task}",
			"activity.postsCount": "协作板帖子：{count}",
			"activity.status.queued": "排队中",
			"activity.status.started": "运行中",
			"activity.status.completed": "完成",
			"activity.status.failed": "失败",
			"activity.status.aborted": "已中止",
			"activity.kind.finding": "发现",
			"activity.kind.question": "问题",
			"activity.kind.request": "请求",
			"activity.kind.blocker": "阻塞",
			"activity.kind.progress": "进度",
			"activity.kind.decision": "决策",
			"activity.priorityHigh": "紧急",
			"tool.title": "Swarm 并行子代理",
			"tool.preparing": "正在准备 Swarm…",
			"tool.running": "{count} 个成员运行中",
			"tool.summary": "{total} 个成员 · 成功 {succeeded} · 失败 {failed}",
			"tool.aborted": "{count} 已中止",
			"tool.failed": "Swarm 失败",
			"tool.items": "任务项",
			"tool.members": "成员",
			"tool.synthesis": "合成报告",
			"tool.synthesisFailed": "合成失败",
			"tool.synthesisTruncated": "报告在输出上限处被截断",
			"tool.digest": "协作板摘要",
			"tool.output": "输出",
			"tool.inspect": "查看记录",
			"tool.noConclusion": "（无最终文本）",
			"tool.truncated": "已截断",
			"tool.task": "任务",
			"tool.status.completed": "完成",
			"tool.status.failed": "失败",
			"tool.status.aborted": "已中止",
			"tool.noMembers": "暂无成员结果",
			"board.post.title": "发布到 Swarm 协作板",
			"board.post.summary": "已发布 {id} 到 Swarm 协作板",
			"board.post.running": "正在发布到 Swarm 协作板…",
			"board.post.kind": "{kind}",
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
			"board.noOutput": "暂无协作板输出"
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
		/** Localized member status label. */
		function memberStatusLabel(status, t) {
			return t(statusKeys[status]);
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
				if (board.synthesis !== void 0) description.push(board.synthesis.status === "completed" ? t("activity.synthesis") : t("activity.synthesisFailed", { message: clipText(board.synthesis.error ?? "unknown error", 120) }));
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
		//#region lib/client/SwarmBoardToolRow.js
		/** Compact chat rows for member-only Swarm board tools. @module @snnh/dsh-swarm/client/SwarmBoardToolRow */
		const BOARD_ICON = (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconAgentsOutlineRegular, { size: 14 });
		/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
		const noop$1 = () => void 0;
		const STYLES$3 = `
.dsh-swarm-board-card { display: flex; flex-direction: column; }
.dsh-swarm-board-dot { flex: none; width: 2px; height: 2px; border-radius: 1px; margin: 0 8px; background: var(--dsw-alias-label-caption); }
.dsh-swarm-board-summary { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--dsh-content-font-size-secondary, 13px); line-height: calc(24px + var(--dsh-content-font-delta, 0px)); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-board-summary-error { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-board-summary-stopped { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-board-body { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 6px 4px; }
.dsh-swarm-board-pre { margin: 0; max-height: 240px; overflow: auto; padding: 8px 10px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-code-block-small); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-board-pre[data-error] { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-board-args { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); white-space: pre-wrap; overflow-wrap: anywhere; }
`;
		function resultText$1(block) {
			if (!("kind" in block)) return null;
			const parts = [];
			for (const item of block.content) parts.push(item.type === "text" ? item.text : JSON.stringify(item, null, 2));
			if (parts.length === 0 && block.error !== void 0) parts.push(`${block.error.name}: ${block.error.code}`);
			return parts.join("\n") || null;
		}
		function firstLine$1(text) {
			const newline = text.indexOf("\n");
			return newline === -1 ? text : text.slice(0, newline);
		}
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
		function settledSummary(toolName, output, t) {
			if (output !== null) return clipText(firstLine$1(output), 160);
			if (toolName === "swarm_board_post") return t("board.post.title");
			if (toolName === "swarm_board_read") return t("board.read.title");
			return t("board.wait.title");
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
			const fields = [];
			const push = (label, value) => {
				if (value !== void 0) fields.push(`${label}=${String(value)}`);
			};
			push("since", block.args.value("since"));
			push("kind", block.args.text("kind"));
			push("from", block.args.text("from"));
			push("to", block.args.text("to"));
			push("mine", block.args.value("mine"));
			push("any", block.args.value("any"));
			push("toMe", block.args.value("toMe"));
			push("timeoutSeconds", block.args.value("timeoutSeconds"));
			return fields.join(" · ");
		}
		/** Render one Swarm board tool call with a compact summary and recorded output. */
		function SwarmBoardToolRow(props) {
			if (props.phase === "preparing") return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-board-card",
				"data-inspect-scope": true,
				"data-tool": props.toolName,
				"data-state": "preparing",
				children: [(0, react_jsx_runtime.jsx)("style", { children: STYLES$3 }), (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: BOARD_ICON,
					title: titleFor(props.toolName, props.t),
					open: false,
					expandable: false,
					onToggle: noop$1,
					running: true,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-board-dot",
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-board-summary",
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: runningSummary(props.toolName, props.t) })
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
			const state = !("kind" in block) ? "running" : block.error?.code === "interrupted" ? "stopped" : block.isError ? "error" : "ok";
			const output = resultText$1(block);
			const summary = state === "running" ? runningSummary(toolName, t) : settledSummary(toolName, output, t);
			const args = argsText(toolName, block, t);
			const title = titleFor(toolName, t);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-board-card",
				"data-inspect-scope": true,
				"data-tool": toolName,
				"data-state": state,
				children: [(0, react_jsx_runtime.jsx)("style", { children: STYLES$3 }), (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: BOARD_ICON,
					title,
					running: state === "running",
					open,
					expandable: true,
					expandOnRowClick: true,
					keepContentWhenOpen: true,
					onToggle: toggle,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-board-dot",
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: `dsh-swarm-board-summary${state === "error" ? " dsh-swarm-board-summary-error" : state === "stopped" ? " dsh-swarm-board-summary-stopped" : ""}`,
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: summary })
					})] }),
					children: (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-swarm-board-body",
						"data-swarm-board-body": "",
						children: [
							args.length > 0 ? (0, react_jsx_runtime.jsx)("p", {
								className: "dsh-swarm-board-args",
								children: args
							}) : null,
							output !== null ? (0, react_jsx_runtime.jsx)("pre", {
								className: "dsh-swarm-board-pre",
								"data-error": state === "error" ? "" : void 0,
								children: output
							}) : (0, react_jsx_runtime.jsx)("p", {
								className: "dsh-swarm-board-args",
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
		//#region lib/client/SwarmModeToggle.js
		/** Session model-menu switch for Swarm mode. @module @snnh/dsh-swarm/client/SwarmModeToggle */
		const STYLES$2 = `
.dsh-swarm-mode-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 32px; padding: 6px 10px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 18px; text-align: left; cursor: pointer; }
.dsh-swarm-mode-row:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-swarm-mode-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dsh-swarm-mode-row:disabled { cursor: default; opacity: 0.6; }
.dsh-swarm-mode-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-swarm-mode-side { display: flex; align-items: center; gap: 8px; flex: none; }
.dsh-swarm-mode-state { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.dsh-swarm-mode-track { position: relative; width: 28px; height: 16px; border-radius: 999px; background: var(--dsw-alias-border-l3); transition: background 120ms ease; }
.dsh-swarm-mode-row[data-checked="true"] .dsh-swarm-mode-track { background: var(--dsw-alias-state-business-primary); }
.dsh-swarm-mode-thumb { position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--dsw-alias-label-primary-foreground); transition: transform 120ms ease; }
.dsh-swarm-mode-row[data-checked="true"] .dsh-swarm-mode-thumb { transform: translateX(12px); }
`;
		/** Render the root-Session Swarm switch inside the model menu. */
		function SwarmModeToggle(props) {
			const addressedChild = props.useSession((snapshot) => snapshot.subagent !== null);
			const listedChild = props.useSessions((state) => state.byId[props.sessionId]?.origin === "subagent");
			if (addressedChild || listedChild) return null;
			return (0, react_jsx_runtime.jsx)(RootSwarmModeToggle, { ...props });
		}
		function RootSwarmModeToggle({ useProjection, sessionId, locked, reportFailure, selectSwarmMode, t }) {
			const view = useProjection("swarm");
			const [pending, setPending] = (0, react.useState)(false);
			const select = (0, react.useCallback)((next) => {
				if (locked || pending) return;
				setPending(true);
				selectSwarmMode(sessionId, next).then((failure) => {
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
				sessionId,
				t
			]);
			if (view === void 0) return null;
			const enabled = view.mode;
			const disabled = locked || pending;
			return (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				role: "switch",
				"aria-checked": enabled,
				"aria-label": t("mode.label"),
				title: t("mode.description"),
				className: "dsh-swarm-mode-row",
				"data-checked": enabled,
				disabled,
				onClick: () => {
					select(!enabled);
				},
				children: [
					(0, react_jsx_runtime.jsx)("style", { children: STYLES$2 }),
					(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-mode-label",
						children: t("mode.label")
					}),
					(0, react_jsx_runtime.jsxs)("span", {
						className: "dsh-swarm-mode-side",
						children: [(0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-mode-state",
							children: pending ? t("mode.pending") : t(enabled ? "mode.on" : "mode.off")
						}), (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-mode-track",
							"aria-hidden": "true",
							children: (0, react_jsx_runtime.jsx)("span", { className: "dsh-swarm-mode-thumb" })
						})]
					})
				]
			});
		}
		//#endregion
		//#region lib/client/SwarmPanel.js
		const STYLES$1 = `
.dsh-swarm-panel { display: flex; flex-direction: column; gap: 10px; padding: 4px 6px 8px 30px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-swarm-panel-section { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.dsh-swarm-panel-heading { font-size: 11px; font-weight: 500; line-height: 16px; color: var(--dsw-alias-label-caption); text-transform: uppercase; letter-spacing: 0.04em; }
.dsh-swarm-panel-member { display: flex; flex-direction: column; gap: 1px; padding: 5px 8px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-1); }
.dsh-swarm-panel-member-head { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.dsh-swarm-panel-name { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-swarm-panel-tags { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-swarm-panel-status { flex: none; font-size: 11px; line-height: 16px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-panel-status[data-status="completed"] { color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-state-success-tertiary); }
.dsh-swarm-panel-status[data-status="started"], .dsh-swarm-panel-status[data-status="queued"] { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); }
.dsh-swarm-panel-status[data-status="failed"] { color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-state-error-secondary); }
.dsh-swarm-panel-status[data-status="aborted"] { color: var(--dsw-alias-state-warn-label); background: var(--dsw-alias-state-warn-tertiary); }
.dsh-swarm-panel-task { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-swarm-panel-reason { color: var(--dsw-alias-state-error-primary); font-size: 11px; line-height: 16px; }
.dsh-swarm-panel-post { display: flex; flex-direction: column; gap: 1px; padding: 5px 8px; border-left: 2px solid var(--dsw-alias-border-l3); }
.dsh-swarm-panel-post[data-kind="decision"] { border-left-color: var(--dsw-alias-state-business-primary); }
.dsh-swarm-panel-post[data-kind="blocker"] { border-left-color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-panel-post[data-kind="request"], .dsh-swarm-panel-post[data-kind="question"] { border-left-color: var(--dsw-alias-state-warn-primary); }
.dsh-swarm-panel-post-meta { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.dsh-swarm-panel-post-from { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-swarm-panel-post-kind { color: var(--dsw-alias-label-secondary); }
.dsh-swarm-panel-post-text { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; white-space: pre-wrap; }
.dsh-swarm-panel-private { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-panel-empty { color: var(--dsw-alias-label-tertiary); font-style: italic; }
.dsh-swarm-panel-pre { margin: 0; padding: 8px 10px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-code-block-small); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-panel-failure { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-panel-summary { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-swarm-panel-details { min-width: 0; }
.dsh-swarm-panel-details summary { cursor: pointer; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 18px; }
`;
		const MAX_PREVIEW_CHARS = 2e3;
		function timeLabel(ts) {
			const date = new Date(ts);
			if (Number.isNaN(date.getTime())) return ts;
			return date.toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
				hour12: false
			});
		}
		function MemberRow({ member, t }) {
			const tags = [
				member.preset,
				member.role,
				`${member.provider}/${member.model}`
			].filter((part) => part !== void 0 && part.length > 0);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-panel-member",
				"data-swarm-member": member.name,
				children: [
					(0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-swarm-panel-member-head",
						children: [
							(0, react_jsx_runtime.jsx)("span", {
								className: "dsh-swarm-panel-name",
								children: `${member.index}. ${member.name}`
							}),
							(0, react_jsx_runtime.jsx)("span", {
								className: "dsh-swarm-panel-status",
								"data-status": member.status,
								children: memberStatusLabel(member.status, t)
							}),
							tags.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
								className: "dsh-swarm-panel-tags",
								children: tags.join(" · ")
							}) : null
						]
					}),
					(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-panel-task",
						children: clipText(member.taskExcerpt, 200)
					}),
					member.reason !== void 0 && member.reason.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-panel-reason",
						children: clipText(member.reason, 300)
					}) : null
				]
			});
		}
		function PostRow({ post, t }) {
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-panel-post",
				"data-kind": post.kind,
				"data-swarm-post": post.id,
				children: [(0, react_jsx_runtime.jsxs)("div", {
					className: "dsh-swarm-panel-post-meta",
					children: [
						(0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-panel-post-from",
							children: post.from
						}),
						(0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-panel-post-kind",
							children: postKindLabel(post.kind, t)
						}),
						post.to !== void 0 ? (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-panel-private",
							children: t("activity.privateTo", { name: post.to })
						}) : null,
						post.priority === "high" ? (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-panel-private",
							children: t("activity.priorityHigh")
						}) : null,
						(0, react_jsx_runtime.jsx)("span", { children: post.replyTo === void 0 ? timeLabel(post.ts) : `↳ ${post.replyTo} · ${timeLabel(post.ts)}` })
					]
				}), (0, react_jsx_runtime.jsx)("span", {
					className: "dsh-swarm-panel-post-text",
					children: post.text
				})]
			});
		}
		function BoardDetails({ board, t }) {
			const recent = board.posts.slice(-10);
			const omitted = board.posts.length - recent.length;
			const synthesis = board.synthesis;
			const report = synthesis?.report;
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-panel",
				"data-swarm-board": board.id,
				children: [
					(0, react_jsx_runtime.jsx)("style", { children: STYLES$1 }),
					(0, react_jsx_runtime.jsxs)("section", {
						className: "dsh-swarm-panel-section",
						children: [(0, react_jsx_runtime.jsx)("div", {
							className: "dsh-swarm-panel-heading",
							children: t("activity.members")
						}), board.members.map((member) => (0, react_jsx_runtime.jsx)(MemberRow, {
							member,
							t
						}, member.name))]
					}),
					(0, react_jsx_runtime.jsxs)("section", {
						className: "dsh-swarm-panel-section",
						children: [
							(0, react_jsx_runtime.jsx)("div", {
								className: "dsh-swarm-panel-heading",
								children: `${t("activity.posts")} · ${board.posts.length}`
							}),
							omitted > 0 ? (0, react_jsx_runtime.jsx)("span", {
								className: "dsh-swarm-panel-summary",
								children: t("activity.morePosts", { count: omitted })
							}) : null,
							recent.length === 0 ? (0, react_jsx_runtime.jsx)("span", {
								className: "dsh-swarm-panel-empty",
								children: t("activity.noPosts")
							}) : null,
							recent.map((post) => (0, react_jsx_runtime.jsx)(PostRow, {
								post,
								t
							}, post.id))
						]
					}),
					synthesis !== void 0 ? (0, react_jsx_runtime.jsxs)("section", {
						className: "dsh-swarm-panel-section",
						children: [(0, react_jsx_runtime.jsx)("div", {
							className: "dsh-swarm-panel-heading",
							children: t("activity.synthesis")
						}), synthesis.status === "completed" && report !== void 0 ? (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("pre", {
							className: "dsh-swarm-panel-pre",
							children: clipText(report, MAX_PREVIEW_CHARS)
						}), synthesis.truncated === true || report.length > MAX_PREVIEW_CHARS ? (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-panel-summary",
							children: t("activity.synthesisTruncated")
						}) : null] }) : synthesis.status === "failed" ? (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-panel-failure",
							children: t("activity.synthesisFailed", { message: clipText(synthesis.error ?? "unknown error", 300) })
						}) : null]
					}) : null,
					board.digest !== void 0 ? (0, react_jsx_runtime.jsxs)("details", {
						className: "dsh-swarm-panel-details",
						children: [(0, react_jsx_runtime.jsx)("summary", { children: t("activity.digest") }), (0, react_jsx_runtime.jsx)("pre", {
							className: "dsh-swarm-panel-pre",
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
				return (0, react_jsx_runtime.jsxs)("div", {
					className: "dsh-swarm-panel",
					"data-swarm-failure": "",
					children: [(0, react_jsx_runtime.jsx)("style", { children: STYLES$1 }), (0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-panel-failure",
						children: t("activity.failure", { message: view.failure })
					})]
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
		//#endregion
		//#region lib/client/SwarmToolCard.js
		/** Chat tool card for spawn_swarm. @module @snnh/dsh-swarm/client/SwarmToolCard */
		const SWARM_ICON = (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconAgentsOutlineRegular, { size: 14 });
		/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
		const noop = () => void 0;
		const STYLES = `
.dsh-swarm-card { display: flex; flex-direction: column; }
.dsh-swarm-dot { flex: none; width: 2px; height: 2px; border-radius: 1px; margin: 0 8px; background: var(--dsw-alias-label-caption); }
.dsh-swarm-summary { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--dsh-content-font-size-secondary, 13px); line-height: calc(24px + var(--dsh-content-font-delta, 0px)); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-summary-error { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-summary-stopped { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-body { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 6px 4px; }
.dsh-swarm-section { display: flex; flex-direction: column; gap: 6px; padding: 9px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-1); }
.dsh-swarm-heading { font-size: 11px; font-weight: 500; line-height: 16px; color: var(--dsw-alias-label-caption); text-transform: uppercase; letter-spacing: 0.04em; }
.dsh-swarm-text { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-pre { margin: 0; max-height: 260px; overflow: auto; padding: 8px 10px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-code-block-small); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-muted { color: var(--dsw-alias-label-tertiary); }
.dsh-swarm-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-swarm-item-head { display: flex; align-items: baseline; gap: 6px; min-width: 0; flex-wrap: wrap; font-size: 12px; line-height: 18px; }
.dsh-swarm-name { font-weight: 500; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.dsh-swarm-tags { color: var(--dsw-alias-label-tertiary); font-size: 11px; overflow-wrap: anywhere; }
.dsh-swarm-task { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; overflow-wrap: anywhere; }
.dsh-swarm-status { flex: none; font-size: 11px; line-height: 16px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-status[data-status="completed"] { color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-state-success-tertiary); }
.dsh-swarm-status[data-status="started"], .dsh-swarm-status[data-status="queued"] { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); }
.dsh-swarm-status[data-status="failed"] { color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-state-error-secondary); }
.dsh-swarm-status[data-status="aborted"] { color: var(--dsw-alias-state-warn-label); background: var(--dsw-alias-state-warn-tertiary); }
.dsh-swarm-error { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-warn { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-error-text { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; white-space: pre-wrap; overflow-wrap: anywhere; }
`;
		function resultText(block) {
			if (!("kind" in block)) return null;
			const parts = [];
			for (const item of block.content) parts.push(item.type === "text" ? item.text : JSON.stringify(item, null, 2));
			if (parts.length === 0 && block.error !== void 0) parts.push(`${block.error.name}: ${block.error.code}`);
			return parts.join("\n") || null;
		}
		function firstLine(text) {
			const newline = text.indexOf("\n");
			return newline === -1 ? text : text.slice(0, newline);
		}
		function memberTags(member) {
			return [member.role, `${member.provider}/${member.model}`].filter((part) => part !== void 0 && part.length > 0);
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
			const count = args?.items.length ?? 0;
			if (state === "running") return t("tool.running", { count });
			if (state === "error" && output !== null) return firstLine(output);
			if (state === "stopped") return t("tool.failed");
			return count > 0 ? t("tool.running", { count }) : t("tool.title");
		}
		/** Render one spawn_swarm tool call as a compact row with an expandable member report. */
		function SwarmToolCard(props) {
			if (props.phase === "preparing") return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-card",
				"data-inspect-scope": true,
				"data-tool": "spawn_swarm",
				"data-state": "preparing",
				children: [(0, react_jsx_runtime.jsx)("style", { children: STYLES }), (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: SWARM_ICON,
					title: props.t("tool.title"),
					open: false,
					expandable: false,
					onToggle: noop,
					running: true,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-dot",
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-summary",
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: props.t("tool.preparing") })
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
			const state = !settled ? "running" : block.error?.code === "interrupted" ? "stopped" : block.isError ? "error" : "ok";
			const summary = summaryFor(meta, args, state, output, t);
			const errorText = settled && block.isError ? output !== null ? firstLine(output) : "Swarm failed" : null;
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-swarm-card",
				"data-inspect-scope": true,
				"data-tool": "spawn_swarm",
				"data-state": state,
				children: [(0, react_jsx_runtime.jsx)("style", { children: STYLES }), (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
					icon: SWARM_ICON,
					title: t("tool.title"),
					running: state === "running",
					open,
					expandable: true,
					expandOnRowClick: true,
					keepContentWhenOpen: true,
					onToggle: toggle,
					collapsedContent: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-dot",
						"data-shimmer-decoration": true,
						"aria-hidden": true
					}), (0, react_jsx_runtime.jsx)("span", {
						className: `dsh-swarm-summary${state === "error" ? " dsh-swarm-summary-error" : state === "stopped" ? " dsh-swarm-summary-stopped" : ""}`,
						children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.TextShimmer, { children: errorText ?? summary })
					})] }),
					children: (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-swarm-body",
						"data-swarm-card-body": "",
						children: [(0, react_jsx_runtime.jsx)(CardBody, {
							meta,
							args,
							settled,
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
			const { meta, args, settled, output, t } = props;
			const sections = [];
			if (meta !== void 0) {
				if (meta.synthesis !== void 0) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: "dsh-swarm-section",
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: "dsh-swarm-heading",
						children: t("tool.synthesis")
					}), meta.synthesis.status === "completed" ? (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [meta.synthesis.report !== void 0 ? (0, react_jsx_runtime.jsx)("pre", {
						className: "dsh-swarm-pre",
						children: meta.synthesis.report
					}) : null, meta.synthesis.truncated === true ? (0, react_jsx_runtime.jsx)("span", {
						className: "dsh-swarm-muted",
						children: t("tool.synthesisTruncated")
					}) : null] }) : (0, react_jsx_runtime.jsxs)("span", {
						className: "dsh-swarm-error-text",
						children: [t("tool.synthesisFailed"), meta.synthesis.error === void 0 ? "" : `: ${meta.synthesis.error}`]
					})]
				}, "synthesis"));
				sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: "dsh-swarm-section",
					children: [
						(0, react_jsx_runtime.jsx)("div", {
							className: "dsh-swarm-heading",
							children: t("tool.members")
						}),
						meta.members.length === 0 ? (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-swarm-muted",
							children: t("tool.noMembers")
						}) : null,
						meta.members.map((member) => {
							const task = args?.items[member.index - 1]?.task;
							const tags = memberTags(member);
							return (0, react_jsx_runtime.jsxs)("div", {
								className: "dsh-swarm-item",
								children: [
									(0, react_jsx_runtime.jsxs)("div", {
										className: "dsh-swarm-item-head",
										children: [
											(0, react_jsx_runtime.jsx)("span", {
												className: "dsh-swarm-name",
												children: `[${member.index}/${meta.total}] ${member.name}`
											}),
											(0, react_jsx_runtime.jsx)("span", {
												className: "dsh-swarm-status",
												"data-status": member.status,
												children: memberStatusLabel(member.status, t)
											}),
											tags.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
												className: "dsh-swarm-tags",
												children: tags.join(" · ")
											}) : null
										]
									}),
									task !== void 0 && task.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
										className: "dsh-swarm-task",
										children: clipText(task, 240)
									}) : null,
									member.status === "completed" ? (0, react_jsx_runtime.jsxs)("span", {
										className: "dsh-swarm-text",
										children: [member.conclusion ?? t("tool.noConclusion"), member.conclusionTruncated === true ? ` (${t("tool.truncated")})` : ""]
									}) : (0, react_jsx_runtime.jsx)("span", {
										className: "dsh-swarm-error-text",
										children: member.error ?? memberStatusLabel(member.status, t)
									})
								]
							}, `${member.index}:${member.name}`);
						})
					]
				}, "members"));
				if (meta.boardDigest !== void 0) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: "dsh-swarm-section",
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: "dsh-swarm-heading",
						children: t("tool.digest")
					}), (0, react_jsx_runtime.jsx)("pre", {
						className: "dsh-swarm-pre",
						children: meta.boardDigest
					})]
				}, "digest"));
			} else {
				if (args !== void 0 && args.items.length > 0) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: "dsh-swarm-section",
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: "dsh-swarm-heading",
						children: settled ? t("tool.output") : t("tool.items")
					}), args.items.map((item, index) => {
						const tags = [
							item.role,
							item.provider !== void 0 && item.model !== void 0 ? `${item.provider}/${item.model}` : void 0,
							item.agentPreset
						].filter((part) => part !== void 0 && part.length > 0);
						return (0, react_jsx_runtime.jsxs)("div", {
							className: "dsh-swarm-item",
							children: [(0, react_jsx_runtime.jsxs)("div", {
								className: "dsh-swarm-item-head",
								children: [(0, react_jsx_runtime.jsx)("span", {
									className: "dsh-swarm-name",
									children: item.name ?? `#${index + 1}`
								}), tags.length > 0 ? (0, react_jsx_runtime.jsx)("span", {
									className: "dsh-swarm-tags",
									children: tags.join(" · ")
								}) : null]
							}), (0, react_jsx_runtime.jsx)("span", {
								className: "dsh-swarm-task",
								children: item.task
							})]
						}, `${index}:${item.task.slice(0, 32)}`);
					})]
				}, "items"));
				if (output !== null) sections.push((0, react_jsx_runtime.jsxs)("section", {
					className: "dsh-swarm-section",
					children: [(0, react_jsx_runtime.jsx)("div", {
						className: "dsh-swarm-heading",
						children: t("tool.output")
					}), (0, react_jsx_runtime.jsx)("pre", {
						className: `dsh-swarm-pre${props.state === "error" ? " dsh-swarm-error" : ""}`,
						children: output
					})]
				}, "output"));
			}
			if (sections.length === 0) return (0, react_jsx_runtime.jsx)("span", {
				className: "dsh-swarm-muted",
				children: t("tool.preparing")
			});
			return (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: sections });
		}
		//#endregion
		//#region lib/client/index.js
		/** Browser services required by the Swarm Client plugin. */
		const inject = ["slots", "locale"];
		/**
		* Mount the Swarm Client UI: model-menu switch, Session panel activity, and tool cards.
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
					if (result.value === void 0) return "The /swarm command is not available in this session.";
					if (result.value.result.kind === "error") return result.value.result.text ?? "The /swarm command failed.";
					return null;
				};
				scope.slots.inject("conversation.input.model.options", () => scope.slots.register({
					name: "conversation.input.model.options",
					id: "swarm",
					locale: NS,
					inject: () => ({ selectSwarmMode })
				}, SwarmModeToggle));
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
	}
});

//# sourceMappingURL=client.js.map