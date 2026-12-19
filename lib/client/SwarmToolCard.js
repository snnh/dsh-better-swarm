import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Chat tool card for spawn_swarm. @module @snnh/dsh-better-swarm/client/SwarmToolCard */
import { useCallback, useState } from 'react';
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives';
import { clipText, memberStatusLabel } from './swarm-activities.js';
import { firstLine, isStoppedMeta, parseSwarmArgs, parseSwarmMeta, resultText } from './card-model.js';
import css from './SwarmToolCard.module.css';
const SWARM_ICON = _jsx(IconAgentsOutlineRegular, { size: 14 });
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = () => undefined;
function memberTags(member) {
    return [member.role, `${member.provider}/${member.model}`].filter((part) => part !== undefined && part.length > 0);
}
function stateStatus(state, t) {
    switch (state) {
        case 'preparing': return t('tool.preparing');
        case 'running': return t('tool.state.running');
        case 'error': return t('tool.failed');
        case 'stopped': return t('tool.stopped');
        default: return null;
    }
}
function summaryFor(meta, args, state, output, t) {
    if (meta !== undefined) {
        const base = t('tool.summary', { total: meta.total, succeeded: meta.succeeded, failed: meta.failed });
        return meta.aborted > 0 ? `${base} · ${t('tool.aborted', { count: meta.aborted })}` : base;
    }
    if (state === 'running') {
        const count = args?.items.length ?? 0;
        return count > 0 ? t('tool.running', { count }) : t('tool.preparing');
    }
    if (state === 'error')
        return output !== null ? clipText(firstLine(output), 160) : t('tool.failed');
    if (state === 'stopped')
        return t('tool.stopped');
    if (output !== null)
        return clipText(firstLine(output), 160);
    return t('tool.empty');
}
function bodyFallback(state, t) {
    if (state === 'error')
        return t('tool.failed');
    if (state === 'stopped')
        return t('tool.stopped');
    if (state === 'ok')
        return t('tool.empty');
    return t('tool.preparing');
}
/** Render one spawn_swarm tool call as a compact row with an expandable member report. */
export function SwarmToolCard(props) {
    const t = props.t;
    if (props.phase === 'preparing') {
        return (_jsxs("div", { className: css.card, "data-inspect-scope": true, "data-tool": "spawn_swarm", "data-state": "preparing", children: [_jsx("span", { className: css.visuallyHidden, children: t('tool.preparing') }), _jsx(DisclosureRow, { icon: SWARM_ICON, title: t('tool.title'), open: false, expandable: false, onToggle: noop, running: true, collapsedContent: (_jsxs(_Fragment, { children: [_jsx("span", { className: css.dot, "data-shimmer-decoration": true, "aria-hidden": true }), _jsx("span", { className: css.summary, children: _jsx(TextShimmer, { children: t('tool.preparing') }) })] })) })] }));
    }
    return _jsx(StartedSwarmToolCard, { ...props });
}
function StartedSwarmToolCard({ block, inspect, t }) {
    const [open, setOpen] = useState(false);
    const toggle = useCallback(() => { setOpen(value => !value); }, []);
    const settled = 'kind' in block;
    const rawArgs = settled ? block.call?.argsRaw : block.argsRaw;
    const args = parseSwarmArgs(rawArgs);
    const meta = settled ? parseSwarmMeta(block.meta) : undefined;
    const output = resultText(block);
    const state = !settled ? 'running'
        : block.error?.code === 'interrupted' ? 'stopped'
            : block.isError || isStoppedMeta(block.meta) ? 'error'
                : 'ok';
    const summary = summaryFor(meta, args, state, output, t);
    const summaryText = state === 'error' && output !== null && meta === undefined ? firstLine(output) : summary;
    const status = stateStatus(state, t);
    return (_jsxs("div", { className: css.card, "data-inspect-scope": true, "data-tool": "spawn_swarm", "data-state": state, children: [status !== null ? _jsx("span", { className: css.visuallyHidden, children: status }) : null, _jsx(DisclosureRow, { icon: SWARM_ICON, title: t('tool.title'), running: state === 'running', open: open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: toggle, collapsedContent: (_jsxs(_Fragment, { children: [_jsx("span", { className: css.dot, "data-shimmer-decoration": true, "aria-hidden": true }), _jsx("span", { className: css.summary, children: _jsx(TextShimmer, { children: summaryText }) })] })), children: _jsxs("div", { className: css.body, "data-swarm-card-body": "", children: [_jsx(CardBody, { meta: meta, args: args, state: state, output: output, t: t }), inspect !== undefined ? _jsx(InspectButton, { label: t('tool.inspect'), onClick: inspect }) : null] }) })] }));
}
function CardBody(props) {
    const { meta, args, state, output, t } = props;
    const { copied, onCopy } = useClipboardCopy(meta?.synthesis?.report ?? '');
    const sections = [];
    if (meta !== undefined) {
        if (meta.synthesis !== undefined) {
            sections.push(_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('tool.synthesis') }), meta.synthesis.status === 'completed' ? (_jsxs(_Fragment, { children: [meta.synthesis.report !== undefined ? _jsx("pre", { className: css.pre, children: meta.synthesis.report }) : _jsx("span", { className: css.muted, children: t('tool.noReport') }), _jsxs("div", { className: css.metaRow, children: [meta.synthesis.turns !== undefined || meta.synthesis.usage !== undefined
                                        ? _jsx("span", { className: css.muted, children: t('tool.synthesisMeta', { turns: meta.synthesis.turns ?? 1, input: meta.synthesis.usage?.inputTokens ?? 0, output: meta.synthesis.usage?.outputTokens ?? 0 }) })
                                        : null, meta.synthesis.report !== undefined
                                        ? _jsx("button", { type: "button", className: css.copyButton, onClick: onCopy, children: copied ? t('tool.copied') : t('tool.copyReport') })
                                        : null] }), meta.synthesis.truncated === true ? _jsx("span", { className: css.muted, children: t('tool.synthesisTruncated') }) : null] })) : (_jsx("span", { className: css.errorText, children: meta.synthesis.error === undefined ? t('tool.synthesisFailed') : `${t('tool.synthesisFailed')}: ${meta.synthesis.error}` }))] }, "synthesis"));
        }
        sections.push(_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('tool.members') }), meta.members.length === 0 ? _jsx("span", { className: css.muted, children: t('tool.noMembers') }) : null, meta.members.map((member) => {
                    const task = args?.items[member.index - 1]?.task;
                    const tags = memberTags(member);
                    const statusValue = ['completed', 'failed', 'aborted'].includes(member.status) ? member.status : 'unknown';
                    return (_jsxs("div", { className: css.item, children: [_jsxs("div", { className: css.itemHead, children: [_jsx("span", { className: css.name, children: `[${member.index}/${meta.total}] ${member.name}` }), _jsx("span", { className: css.status, "data-status": statusValue, children: memberStatusLabel(member.status, t) }), tags.length > 0 ? _jsx("span", { className: css.tags, children: tags.join(' · ') }) : null, member.turns !== undefined || member.toolsUsed !== undefined
                                        ? _jsx("span", { className: css.tags, children: t('tool.progress', { turns: member.turns ?? 0, tools: member.toolsUsed ?? 0 }) })
                                        : null] }), task !== undefined && task.length > 0 ? _jsx("span", { className: css.task, children: clipText(task, 240) }) : null, member.status === 'completed' ? (_jsxs("span", { className: css.text, children: [member.conclusion ?? t('tool.noConclusion'), member.conclusionTruncated === true ? ` (${t('tool.truncated')})` : ''] })) : (_jsx("span", { className: css.errorText, children: member.error ?? memberStatusLabel(member.status, t) }))] }, `${member.index}:${member.name}`));
                })] }, "members"));
        if (meta.boardDigest !== undefined) {
            sections.push(_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('tool.digest') }), _jsx("pre", { className: css.pre, children: meta.boardDigest })] }, "digest"));
        }
    }
    else {
        if (args !== undefined && args.items.length > 0) {
            sections.push(_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('tool.items') }), args.items.map((item, index) => {
                        const tags = [item.role, item.provider !== undefined && item.model !== undefined ? `${item.provider}/${item.model}` : undefined, item.agentPreset].filter((part) => part !== undefined && part.length > 0);
                        return (_jsxs("div", { className: css.item, children: [_jsxs("div", { className: css.itemHead, children: [_jsx("span", { className: css.name, children: item.name ?? `#${index + 1}` }), tags.length > 0 ? _jsx("span", { className: css.tags, children: tags.join(' · ') }) : null] }), _jsx("span", { className: css.task, children: item.task })] }, `${index}:${item.task}`));
                    })] }, "items"));
        }
        if (output !== null) {
            sections.push(_jsxs("section", { className: css.section, children: [_jsx("div", { className: css.heading, children: t('tool.output') }), _jsx("pre", { className: css.pre, "data-error": state === 'error' ? '' : undefined, children: output })] }, "output"));
        }
    }
    if (sections.length === 0)
        return _jsx("span", { className: css.muted, children: bodyFallback(state, t) });
    return _jsx(_Fragment, { children: sections });
}
//# sourceMappingURL=SwarmToolCard.js.map