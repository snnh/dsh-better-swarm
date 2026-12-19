import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { IconAgentsOutlineRegular, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives';
import { auditEventLabel, clipText, memberStatusLabel, postKindLabel, shortSwarmId } from './swarm-activities.js';
import css from './SwarmView.module.css';
const MAX_POSTS = 20;
const MAX_PREVIEW_CHARS = 4000;
function BoardCard({ board, t, openTranscript }) {
    const synthesis = board.synthesis;
    const report = synthesis?.report;
    const { copied, onCopy } = useClipboardCopy(report ?? '');
    const recent = board.posts.slice(-MAX_POSTS);
    const omitted = board.posts.length - recent.length;
    const audit = board.audit ?? [];
    return (_jsxs("section", { className: css.board, "data-swarm-board": board.id, children: [_jsxs("header", { className: css.boardHead, children: [_jsx(IconAgentsOutlineRegular, { size: 16 }), _jsx("span", { className: css.boardTitle, children: t('tool.title') }), _jsx("span", { className: css.boardId, children: shortSwarmId(board.id) }), board.outcome !== undefined ? _jsx("span", { className: css.badge, "data-outcome": board.outcome, children: board.outcome }) : null] }), _jsxs("div", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('view.members') }), board.members.map((member) => {
                        const tags = [member.preset, member.role, `${member.provider}/${member.model}`].filter((part) => part !== undefined && part.length > 0);
                        return (_jsxs("div", { className: css.member, children: [_jsxs("div", { className: css.memberHead, children: [_jsx("span", { className: css.name, children: `${member.index}. ${member.name}` }), _jsx("span", { className: css.status, children: memberStatusLabel(member.status, t) }), tags.length > 0 ? _jsx("span", { className: css.tags, children: tags.join(' · ') }) : null, member.turns !== undefined || member.toolsUsed !== undefined
                                            ? _jsx("span", { className: css.tags, children: t('activity.progressDetail', { turns: member.turns ?? 0, tools: member.toolsUsed ?? 0 }) })
                                            : null, member.childId !== undefined
                                            ? _jsx("button", { type: "button", className: css.linkButton, onClick: () => { openTranscript(member.childId ?? ''); }, children: t('view.openTranscript') })
                                            : null] }), _jsx("span", { className: css.task, children: clipText(member.taskExcerpt, 200) }), member.reason !== undefined && member.reason.length > 0 ? _jsx("span", { className: css.reason, children: clipText(member.reason, 300) }) : null] }, member.name));
                    })] }), _jsxs("div", { className: css.section, children: [_jsx("div", { className: css.heading, children: `${t('view.posts')} · ${board.posts.length}` }), omitted > 0 ? _jsx("span", { className: css.summary, children: t('activity.morePosts', { count: omitted }) }) : null, recent.length === 0 ? _jsx("span", { className: css.summary, children: t('view.noPosts') }) : null, recent.map(post => (_jsxs("div", { className: css.post, "data-kind": post.kind, children: [_jsxs("div", { className: css.postMeta, children: [_jsx("span", { className: css.name, children: post.from }), _jsx("span", { children: postKindLabel(post.kind, t) }), post.to !== undefined ? _jsx("span", { children: t('activity.privateTo', { name: post.to }) }) : null, post.priority === 'high' ? _jsx("span", { children: t('activity.priorityHigh') }) : null] }), _jsx("span", { className: css.postText, children: clipText(post.text, 2000) })] }, post.id)))] }), synthesis !== undefined ? (_jsxs("div", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('view.synthesis') }), synthesis.status === 'completed' ? (_jsxs(_Fragment, { children: [report !== undefined ? _jsx("pre", { className: css.pre, children: clipText(report, MAX_PREVIEW_CHARS) }) : _jsx("span", { className: css.summary, children: t('activity.noReport') }), _jsxs("div", { className: css.metaRow, children: [synthesis.turns !== undefined || synthesis.usage !== undefined
                                        ? _jsx("span", { className: css.summary, children: t('activity.synthesisMeta', { turns: synthesis.turns ?? 1, input: synthesis.usage?.inputTokens ?? 0, output: synthesis.usage?.outputTokens ?? 0 }) })
                                        : null, report !== undefined ? _jsx("button", { type: "button", className: css.linkButton, onClick: onCopy, children: copied ? t('view.copied') : t('view.copyReport') }) : null] })] })) : synthesis.status === 'running' ? (_jsx("span", { className: css.summary, children: t('activity.synthesisRunning') })) : (_jsx("span", { className: css.reason, children: t('activity.synthesisFailed', { message: clipText(synthesis.error ?? t('activity.unknownError'), 300) }) }))] })) : null, board.digest !== undefined ? (_jsxs("details", { className: css.details, children: [_jsx("summary", { children: t('view.digest') }), _jsx("pre", { className: css.pre, children: clipText(board.digest, MAX_PREVIEW_CHARS) })] })) : null, audit.length > 0 ? (_jsxs("details", { className: css.details, children: [_jsx("summary", { children: `${t('view.audit')} · ${audit.length}` }), _jsx("div", { className: css.auditList, children: audit.map(entry => (_jsx("span", { className: css.summary, "data-audit-event": entry.event, children: `${auditEventLabel(entry, t)}${entry.reason === undefined ? '' : `: ${clipText(entry.reason, 200)}`}` }, entry.id))) })] })) : null] }));
}
/**
 * Render every Swarm board of the current Session in the main Conversation view.
 * @param props - Swarm projection, child-transcript navigation, and locale.
 * @returns the board list, an empty notice, or a projection-failure notice.
 */
export function SwarmView({ useProjection, openTranscript, t }) {
    const view = useProjection('swarm');
    if (view === undefined)
        return _jsx("div", { className: css.root, children: _jsx("span", { className: css.summary, children: t('view.empty') }) });
    return (_jsxs("div", { className: css.root, "data-swarm-view": "", children: [view.failure !== undefined ? _jsx("span", { className: css.reason, children: t('activity.failure', { message: view.failure }) }) : null, view.swarms.length === 0 ? _jsx("span", { className: css.summary, children: t('view.empty') }) : null, [...view.swarms].reverse().map(board => (_jsx(BoardCard, { board: board, t: t, openTranscript: openTranscript }, board.id)))] }));
}
//# sourceMappingURL=SwarmView.js.map