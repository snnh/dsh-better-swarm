import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Chat tool card for spawn_swarm. @module @snnh/dsh-swarm/client/SwarmToolCard */
import { useCallback, useState } from 'react';
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer } from '@deepseek-ai/dsh-client-ui-primitives';
import { clipText, memberStatusLabel } from './swarm-activities.js';
import { parseSwarmArgs, parseSwarmMeta } from './card-model.js';
const SWARM_ICON = _jsx(IconAgentsOutlineRegular, { size: 14 });
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = () => undefined;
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
    if (!('kind' in block))
        return null;
    const parts = [];
    for (const item of block.content) {
        parts.push(item.type === 'text' ? item.text : JSON.stringify(item, null, 2));
    }
    if (parts.length === 0 && block.error !== undefined)
        parts.push(`${block.error.name}: ${block.error.code}`);
    return parts.join('\n') || null;
}
function firstLine(text) {
    const newline = text.indexOf('\n');
    return newline === -1 ? text : text.slice(0, newline);
}
function memberTags(member) {
    return [member.role, `${member.provider}/${member.model}`].filter((part) => part !== undefined && part.length > 0);
}
function summaryFor(meta, args, state, output, t) {
    if (meta !== undefined) {
        const base = t('tool.summary', { total: meta.total, succeeded: meta.succeeded, failed: meta.failed });
        return meta.aborted > 0 ? `${base} · ${t('tool.aborted', { count: meta.aborted })}` : base;
    }
    const count = args?.items.length ?? 0;
    if (state === 'running')
        return t('tool.running', { count });
    if (state === 'error' && output !== null)
        return firstLine(output);
    if (state === 'stopped')
        return t('tool.failed');
    return count > 0 ? t('tool.running', { count }) : t('tool.title');
}
/** Render one spawn_swarm tool call as a compact row with an expandable member report. */
export function SwarmToolCard(props) {
    if (props.phase === 'preparing') {
        return (_jsxs("div", { className: "dsh-swarm-card", "data-inspect-scope": true, "data-tool": "spawn_swarm", "data-state": "preparing", children: [_jsx("style", { children: STYLES }), _jsx(DisclosureRow, { icon: SWARM_ICON, title: props.t('tool.title'), open: false, expandable: false, onToggle: noop, running: true, collapsedContent: (_jsxs(_Fragment, { children: [_jsx("span", { className: "dsh-swarm-dot", "data-shimmer-decoration": true, "aria-hidden": true }), _jsx("span", { className: "dsh-swarm-summary", children: _jsx(TextShimmer, { children: props.t('tool.preparing') }) })] })) })] }));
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
    const state = !settled ? 'running' : block.error?.code === 'interrupted' ? 'stopped' : block.isError ? 'error' : 'ok';
    const summary = summaryFor(meta, args, state, output, t);
    const errorText = settled && block.isError ? (output !== null ? firstLine(output) : 'Swarm failed') : null;
    return (_jsxs("div", { className: "dsh-swarm-card", "data-inspect-scope": true, "data-tool": "spawn_swarm", "data-state": state, children: [_jsx("style", { children: STYLES }), _jsx(DisclosureRow, { icon: SWARM_ICON, title: t('tool.title'), running: state === 'running', open: open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: toggle, collapsedContent: (_jsxs(_Fragment, { children: [_jsx("span", { className: "dsh-swarm-dot", "data-shimmer-decoration": true, "aria-hidden": true }), _jsx("span", { className: `dsh-swarm-summary${state === 'error' ? ' dsh-swarm-summary-error' : state === 'stopped' ? ' dsh-swarm-summary-stopped' : ''}`, children: _jsx(TextShimmer, { children: errorText ?? summary }) })] })), children: _jsxs("div", { className: "dsh-swarm-body", "data-swarm-card-body": "", children: [_jsx(CardBody, { meta: meta, args: args, settled: settled, state: state, output: output, t: t }), inspect !== undefined ? _jsx(InspectButton, { label: t('tool.inspect'), onClick: inspect }) : null] }) })] }));
}
function CardBody(props) {
    const { meta, args, settled, output, t } = props;
    const sections = [];
    if (meta !== undefined) {
        if (meta.synthesis !== undefined) {
            sections.push(_jsxs("section", { className: "dsh-swarm-section", children: [_jsx("div", { className: "dsh-swarm-heading", children: t('tool.synthesis') }), meta.synthesis.status === 'completed' ? (_jsxs(_Fragment, { children: [meta.synthesis.report !== undefined ? _jsx("pre", { className: "dsh-swarm-pre", children: meta.synthesis.report }) : null, meta.synthesis.truncated === true ? _jsx("span", { className: "dsh-swarm-muted", children: t('tool.synthesisTruncated') }) : null] })) : (_jsxs("span", { className: "dsh-swarm-error-text", children: [t('tool.synthesisFailed'), meta.synthesis.error === undefined ? '' : `: ${meta.synthesis.error}`] }))] }, "synthesis"));
        }
        sections.push(_jsxs("section", { className: "dsh-swarm-section", children: [_jsx("div", { className: "dsh-swarm-heading", children: t('tool.members') }), meta.members.length === 0 ? _jsx("span", { className: "dsh-swarm-muted", children: t('tool.noMembers') }) : null, meta.members.map((member) => {
                    const task = args?.items[member.index - 1]?.task;
                    const tags = memberTags(member);
                    return (_jsxs("div", { className: "dsh-swarm-item", children: [_jsxs("div", { className: "dsh-swarm-item-head", children: [_jsx("span", { className: "dsh-swarm-name", children: `[${member.index}/${meta.total}] ${member.name}` }), _jsx("span", { className: "dsh-swarm-status", "data-status": member.status, children: memberStatusLabel(member.status, t) }), tags.length > 0 ? _jsx("span", { className: "dsh-swarm-tags", children: tags.join(' · ') }) : null] }), task !== undefined && task.length > 0 ? _jsx("span", { className: "dsh-swarm-task", children: clipText(task, 240) }) : null, member.status === 'completed' ? (_jsxs("span", { className: "dsh-swarm-text", children: [member.conclusion ?? t('tool.noConclusion'), member.conclusionTruncated === true ? ` (${t('tool.truncated')})` : ''] })) : (_jsx("span", { className: "dsh-swarm-error-text", children: member.error ?? memberStatusLabel(member.status, t) }))] }, `${member.index}:${member.name}`));
                })] }, "members"));
        if (meta.boardDigest !== undefined) {
            sections.push(_jsxs("section", { className: "dsh-swarm-section", children: [_jsx("div", { className: "dsh-swarm-heading", children: t('tool.digest') }), _jsx("pre", { className: "dsh-swarm-pre", children: meta.boardDigest })] }, "digest"));
        }
    }
    else {
        if (args !== undefined && args.items.length > 0) {
            sections.push(_jsxs("section", { className: "dsh-swarm-section", children: [_jsx("div", { className: "dsh-swarm-heading", children: settled ? t('tool.output') : t('tool.items') }), args.items.map((item, index) => {
                        const tags = [item.role, item.provider !== undefined && item.model !== undefined ? `${item.provider}/${item.model}` : undefined, item.agentPreset].filter((part) => part !== undefined && part.length > 0);
                        return (_jsxs("div", { className: "dsh-swarm-item", children: [_jsxs("div", { className: "dsh-swarm-item-head", children: [_jsx("span", { className: "dsh-swarm-name", children: item.name ?? `#${index + 1}` }), tags.length > 0 ? _jsx("span", { className: "dsh-swarm-tags", children: tags.join(' · ') }) : null] }), _jsx("span", { className: "dsh-swarm-task", children: item.task })] }, `${index}:${item.task.slice(0, 32)}`));
                    })] }, "items"));
        }
        if (output !== null) {
            sections.push(_jsxs("section", { className: "dsh-swarm-section", children: [_jsx("div", { className: "dsh-swarm-heading", children: t('tool.output') }), _jsx("pre", { className: `dsh-swarm-pre${props.state === 'error' ? ' dsh-swarm-error' : ''}`, children: output })] }, "output"));
        }
    }
    if (sections.length === 0)
        return _jsx("span", { className: "dsh-swarm-muted", children: t('tool.preparing') });
    return _jsx(_Fragment, { children: sections });
}
//# sourceMappingURL=SwarmToolCard.js.map