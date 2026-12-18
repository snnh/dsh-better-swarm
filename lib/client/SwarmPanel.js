import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { IconAgentsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives';
import { clipText, memberStatusLabel, postKindLabel } from './swarm-activities.js';
const STYLES = `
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
const MAX_PANEL_POSTS = 10;
const MAX_PREVIEW_CHARS = 2000;
function timeLabel(ts) {
    const date = new Date(ts);
    if (Number.isNaN(date.getTime()))
        return ts;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}
function MemberRow({ member, t }) {
    const tags = [member.preset, member.role, `${member.provider}/${member.model}`]
        .filter((part) => part !== undefined && part.length > 0);
    return (_jsxs("div", { className: "dsh-swarm-panel-member", "data-swarm-member": member.name, children: [_jsxs("div", { className: "dsh-swarm-panel-member-head", children: [_jsx("span", { className: "dsh-swarm-panel-name", children: `${member.index}. ${member.name}` }), _jsx("span", { className: "dsh-swarm-panel-status", "data-status": member.status, children: memberStatusLabel(member.status, t) }), tags.length > 0 ? _jsx("span", { className: "dsh-swarm-panel-tags", children: tags.join(' · ') }) : null] }), _jsx("span", { className: "dsh-swarm-panel-task", children: clipText(member.taskExcerpt, 200) }), member.reason !== undefined && member.reason.length > 0
                ? _jsx("span", { className: "dsh-swarm-panel-reason", children: clipText(member.reason, 300) })
                : null] }));
}
function PostRow({ post, t }) {
    return (_jsxs("div", { className: "dsh-swarm-panel-post", "data-kind": post.kind, "data-swarm-post": post.id, children: [_jsxs("div", { className: "dsh-swarm-panel-post-meta", children: [_jsx("span", { className: "dsh-swarm-panel-post-from", children: post.from }), _jsx("span", { className: "dsh-swarm-panel-post-kind", children: postKindLabel(post.kind, t) }), post.to !== undefined ? _jsx("span", { className: "dsh-swarm-panel-private", children: t('activity.privateTo', { name: post.to }) }) : null, post.priority === 'high' ? _jsx("span", { className: "dsh-swarm-panel-private", children: t('activity.priorityHigh') }) : null, _jsx("span", { children: post.replyTo === undefined ? timeLabel(post.ts) : `↳ ${post.replyTo} · ${timeLabel(post.ts)}` })] }), _jsx("span", { className: "dsh-swarm-panel-post-text", children: post.text })] }));
}
function BoardDetails({ board, t }) {
    const recent = board.posts.slice(-MAX_PANEL_POSTS);
    const omitted = board.posts.length - recent.length;
    const synthesis = board.synthesis;
    const report = synthesis?.report;
    return (_jsxs("div", { className: "dsh-swarm-panel", "data-swarm-board": board.id, children: [_jsx("style", { children: STYLES }), _jsxs("section", { className: "dsh-swarm-panel-section", children: [_jsx("div", { className: "dsh-swarm-panel-heading", children: t('activity.members') }), board.members.map(member => _jsx(MemberRow, { member: member, t: t }, member.name))] }), _jsxs("section", { className: "dsh-swarm-panel-section", children: [_jsx("div", { className: "dsh-swarm-panel-heading", children: `${t('activity.posts')} · ${board.posts.length}` }), omitted > 0 ? _jsx("span", { className: "dsh-swarm-panel-summary", children: t('activity.morePosts', { count: omitted }) }) : null, recent.length === 0 ? _jsx("span", { className: "dsh-swarm-panel-empty", children: t('activity.noPosts') }) : null, recent.map(post => _jsx(PostRow, { post: post, t: t }, post.id))] }), synthesis !== undefined ? (_jsxs("section", { className: "dsh-swarm-panel-section", children: [_jsx("div", { className: "dsh-swarm-panel-heading", children: t('activity.synthesis') }), synthesis.status === 'completed' && report !== undefined ? (_jsxs(_Fragment, { children: [_jsx("pre", { className: "dsh-swarm-panel-pre", children: clipText(report, MAX_PREVIEW_CHARS) }), synthesis.truncated === true || report.length > MAX_PREVIEW_CHARS ? _jsx("span", { className: "dsh-swarm-panel-summary", children: t('activity.synthesisTruncated') }) : null] })) : synthesis.status === 'failed' ? (_jsx("span", { className: "dsh-swarm-panel-failure", children: t('activity.synthesisFailed', { message: clipText(synthesis.error ?? 'unknown error', 300) }) })) : null] })) : null, board.digest !== undefined ? (_jsxs("details", { className: "dsh-swarm-panel-details", children: [_jsx("summary", { children: t('activity.digest') }), _jsx("pre", { className: "dsh-swarm-panel-pre", children: clipText(board.digest, MAX_PREVIEW_CHARS) })] })) : null] }));
}
/** Render the expanded Swarm board or projection failure. */
export function SwarmActivityContent({ itemId, useProjection, t }) {
    const view = useProjection('swarm');
    if (view === undefined)
        return null;
    if (itemId === '__swarm_failure__') {
        if (view.failure === undefined)
            return null;
        return _jsxs("div", { className: "dsh-swarm-panel", "data-swarm-failure": "", children: [_jsx("style", { children: STYLES }), _jsx("span", { className: "dsh-swarm-panel-failure", children: t('activity.failure', { message: view.failure }) })] });
    }
    const board = view.swarms.find(candidate => candidate.id === itemId);
    if (board === undefined)
        return null;
    return _jsx(BoardDetails, { board: board, t: t });
}
/** Small Swarm glyph used by the Session panel and island. */
export function SwarmActivityIcon() {
    return _jsx(IconAgentsOutlineRegular, { size: 16 });
}
//# sourceMappingURL=SwarmPanel.js.map