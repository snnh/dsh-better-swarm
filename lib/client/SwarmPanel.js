import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { IconAgentsOutlineRegular, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives';
import { auditEventLabel, clipText, memberStatusLabel, postKindLabel } from './swarm-activities.js';
import css from './SwarmPanel.module.css';
const MAX_PANEL_POSTS = 10;
const MAX_PREVIEW_CHARS = 2000;
const MAX_POST_CHARS = 2000;
function timeLabel(ts, t) {
    const date = new Date(ts);
    if (Number.isNaN(date.getTime()))
        return ts;
    return new Intl.DateTimeFormat(t('time.locale'), {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).format(date);
}
function MemberRow({ member, t, openTranscript }) {
    const tags = [member.preset, member.role, `${member.provider}/${member.model}`]
        .filter((part) => part !== undefined && part.length > 0);
    const statusValue = ['queued', 'started', 'completed', 'failed', 'aborted'].includes(member.status) ? member.status : 'unknown';
    return (_jsxs("div", { className: css.member, "data-swarm-member": member.name, children: [_jsxs("div", { className: css.memberHead, children: [_jsx("span", { className: css.name, children: `${member.index}. ${member.name}` }), _jsx("span", { className: css.status, "data-status": statusValue, children: memberStatusLabel(member.status, t) }), tags.length > 0 ? _jsx("span", { className: css.tags, children: tags.join(' · ') }) : null, member.turns !== undefined || member.toolsUsed !== undefined
                        ? _jsx("span", { className: css.tags, children: t('activity.progressDetail', { turns: member.turns ?? 0, tools: member.toolsUsed ?? 0 }) })
                        : null, member.childId !== undefined && openTranscript !== undefined
                        ? _jsx("button", { type: "button", className: css.linkButton, onClick: () => { openTranscript(member.childId ?? ''); }, children: t('activity.openTranscript') })
                        : null] }), _jsx("span", { className: css.task, children: clipText(member.taskExcerpt, 200) }), member.reason !== undefined && member.reason.length > 0
                ? _jsx("span", { className: css.reason, children: clipText(member.reason, 300) })
                : null] }));
}
function PostRow({ post, t }) {
    const time = timeLabel(post.ts, t);
    return (_jsxs("div", { className: css.post, "data-kind": post.kind, "data-swarm-post": post.id, children: [_jsxs("div", { className: css.postMeta, children: [_jsx("span", { className: css.postFrom, children: post.from }), _jsx("span", { className: css.postKind, children: postKindLabel(post.kind, t) }), post.to !== undefined ? _jsx("span", { className: css.private, children: t('activity.privateTo', { name: post.to }) }) : null, post.priority === 'high' ? _jsx("span", { className: css.private, children: t('activity.priorityHigh') }) : null, _jsx("span", { children: post.replyTo === undefined ? time : `↳ ${post.replyTo} · ${time}` })] }), _jsx("span", { className: css.postText, children: clipText(post.text, MAX_POST_CHARS) })] }));
}
function BoardDetails({ board, t, openTranscript }) {
    const recent = board.posts.slice(-MAX_PANEL_POSTS);
    const omitted = board.posts.length - recent.length;
    const synthesis = board.synthesis;
    const report = synthesis?.report;
    const { copied, onCopy } = useClipboardCopy(report ?? '');
    const audit = board.audit ?? [];
    return (_jsxs("div", { className: css.panel, "data-swarm-board": board.id, children: [_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('activity.members') }), board.members.map(member => _jsx(MemberRow, { member: member, t: t, ...(openTranscript === undefined ? {} : { openTranscript }) }, member.name))] }), _jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: `${t('activity.posts')} · ${board.posts.length}` }), omitted > 0 ? _jsx("span", { className: css.summary, children: t('activity.morePosts', { count: omitted }) }) : null, recent.length === 0 ? _jsx("span", { className: css.empty, children: t('activity.noPosts') }) : null, recent.map(post => _jsx(PostRow, { post: post, t: t }, post.id))] }), synthesis !== undefined ? (_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('activity.synthesis') }), synthesis.status === 'completed' && report !== undefined ? (_jsxs(_Fragment, { children: [_jsx("pre", { className: css.pre, children: clipText(report, MAX_PREVIEW_CHARS) }), _jsxs("div", { className: css.synthesisMeta, children: [synthesis.turns !== undefined || synthesis.usage !== undefined
                                        ? _jsx("span", { className: css.summary, children: t('activity.synthesisMeta', { turns: synthesis.turns ?? 1, input: synthesis.usage?.inputTokens ?? 0, output: synthesis.usage?.outputTokens ?? 0 }) })
                                        : null, _jsx("button", { type: "button", className: css.linkButton, onClick: onCopy, children: copied ? t('activity.copied') : t('activity.copyReport') })] }), synthesis.truncated === true || report.length > MAX_PREVIEW_CHARS ? _jsx("span", { className: css.summary, children: t('activity.synthesisTruncated') }) : null] })) : synthesis.status === 'running' ? (_jsx("span", { className: css.summary, children: t('activity.synthesisRunning') })) : synthesis.status === 'failed' ? (_jsx("span", { className: css.failure, children: t('activity.synthesisFailed', { message: clipText(synthesis.error ?? t('activity.unknownError'), 300) }) })) : (_jsx("span", { className: css.empty, children: t('activity.noReport') }))] })) : null, board.digest !== undefined ? (_jsxs("details", { className: css.details, children: [_jsx("summary", { children: t('activity.digest') }), _jsx("pre", { className: css.pre, children: clipText(board.digest, MAX_PREVIEW_CHARS) })] })) : null, audit.length > 0 ? (_jsxs("details", { className: css.details, children: [_jsx("summary", { children: `${t('activity.audit')} · ${audit.length}` }), _jsx("div", { className: css.auditList, children: audit.map(entry => (_jsx("span", { className: css.summary, "data-audit-event": entry.event, children: `${timeLabel(entry.ts, t)} · ${auditEventLabel(entry, t)}${entry.reason === undefined ? '' : `: ${clipText(entry.reason, 200)}`}` }, entry.id))) })] })) : null] }));
}
/** Render the expanded Swarm board or projection failure. */
export function SwarmActivityContent({ itemId, useProjection, t, openTranscript }) {
    const view = useProjection('swarm');
    if (view === undefined)
        return null;
    if (itemId === '__swarm_failure__') {
        if (view.failure === undefined)
            return null;
        return _jsx("div", { className: css.panel, "data-swarm-failure": "", children: _jsx("span", { className: css.failure, children: t('activity.failure', { message: view.failure }) }) });
    }
    const board = view.swarms.find(candidate => candidate.id === itemId);
    if (board === undefined)
        return null;
    return _jsx(BoardDetails, { board: board, t: t, ...(openTranscript === undefined ? {} : { openTranscript }) });
}
/** Small Swarm glyph used by the Session panel and island. */
export function SwarmActivityIcon() {
    return _jsx(IconAgentsOutlineRegular, { size: 16 });
}
//# sourceMappingURL=SwarmPanel.js.map