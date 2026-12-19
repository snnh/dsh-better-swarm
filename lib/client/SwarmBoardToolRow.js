import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Compact chat rows for member-only Swarm board tools. @module @snnh/dsh-better-swarm/client/SwarmBoardToolRow */
import { useCallback, useState } from 'react';
import { DisclosureRow, IconAgentsOutlineRegular, InspectButton, TextShimmer } from '@deepseek-ai/dsh-client-ui-primitives';
import { clipText, postKindLabel } from './swarm-activities.js';
import { firstLine, isStoppedMeta, resultText } from './card-model.js';
import css from './SwarmBoardToolRow.module.css';
const BOARD_ICON = _jsx(IconAgentsOutlineRegular, { size: 14 });
/* v8 ignore next -- Non-expandable rows never invoke the toggle callback. */
const noop = () => undefined;
function titleFor(toolName, t) {
    if (toolName === 'swarm_board_post')
        return t('board.post.title');
    if (toolName === 'swarm_board_read')
        return t('board.read.title');
    return t('board.wait.title');
}
function runningSummary(toolName, t) {
    if (toolName === 'swarm_board_post')
        return t('board.post.running');
    if (toolName === 'swarm_board_read')
        return t('board.read.running');
    return t('board.wait.running');
}
function stateStatus(state, t) {
    if (state === 'preparing')
        return t('board.state.preparing');
    if (state === 'running')
        return t('board.state.running');
    if (state === 'error')
        return t('board.state.failed');
    if (state === 'stopped')
        return t('board.state.stopped');
    return '';
}
function settledSummary(toolName, state, output, t) {
    if (output !== null) {
        const line = firstLine(output);
        if (toolName === 'swarm_board_post') {
            const match = /^posted (\S+)/.exec(line);
            if (match?.[1] !== undefined)
                return t('board.post.summary', { id: match[1] });
        }
        if (toolName === 'swarm_wait') {
            if (line.startsWith('(timeout)'))
                return t('board.wait.timeout');
            if (line.startsWith('(terminal)'))
                return t('board.wait.terminal');
            if (line.startsWith('(offset='))
                return t('board.wait.summary');
            return t('board.wait.hit');
        }
        if (toolName === 'swarm_board_read' && (line.startsWith('(board is empty)') || line.startsWith('(no new entries'))) {
            return t('board.read.summary');
        }
        return clipText(line, 160);
    }
    if (state === 'error')
        return t('board.state.failed');
    if (state === 'stopped')
        return t('board.state.stopped');
    return t('board.noOutput');
}
function argsText(toolName, block, t) {
    if (toolName === 'swarm_board_post') {
        const text = block.args.text('text') ?? '';
        const kind = block.args.text('kind');
        const to = block.args.text('to');
        const priority = block.args.text('priority');
        const parts = [kind === undefined ? '' : postKindLabel(kind, t), clipText(text, 240)];
        if (to !== undefined && to.length > 0)
            parts.push(t('activity.privateTo', { name: to }));
        if (priority === 'high')
            parts.push(t('activity.priorityHigh'));
        if (block.args.value('direct') === true)
            parts.push(t('board.post.direct'));
        return parts.filter(part => part.length > 0).join(' · ');
    }
    if (toolName === 'swarm_wait') {
        const parts = [];
        const from = block.args.text('from');
        if (from !== undefined && from.length > 0)
            parts.push(t('board.wait.from', { name: from }));
        if (block.args.value('any') === true)
            parts.push(t('board.wait.any'));
        const since = block.args.value('since');
        if (since !== undefined)
            parts.push(`since=${String(since)}`);
        const timeoutSeconds = block.args.value('timeoutSeconds');
        if (timeoutSeconds !== undefined)
            parts.push(`timeoutSeconds=${String(timeoutSeconds)}`);
        return parts.join(' · ');
    }
    const fields = [];
    const push = (label, value) => { if (value !== undefined)
        fields.push(`${label}=${String(value)}`); };
    push('since', block.args.value('since'));
    const kind = block.args.text('kind');
    if (kind !== undefined)
        fields.push(postKindLabel(kind, t));
    push('from', block.args.text('from'));
    push('to', block.args.text('to'));
    push('mine', block.args.value('mine'));
    return fields.join(' · ');
}
/** Render one Swarm board tool call with a compact summary and recorded output. */
export function SwarmBoardToolRow(props) {
    const t = props.t;
    if (props.phase === 'preparing') {
        return (_jsxs("div", { className: css.card, "data-inspect-scope": true, "data-tool": props.toolName, "data-state": "preparing", children: [_jsx("span", { className: css.visuallyHidden, children: stateStatus('preparing', t) }), _jsx(DisclosureRow, { icon: BOARD_ICON, title: titleFor(props.toolName, t), open: false, expandable: false, onToggle: noop, running: true, collapsedContent: (_jsxs(_Fragment, { children: [_jsx("span", { className: css.dot, "data-shimmer-decoration": true, "aria-hidden": true }), _jsx("span", { className: css.summary, children: _jsx(TextShimmer, { children: runningSummary(props.toolName, t) }) })] })) })] }));
    }
    return _jsx(StartedBoardToolRow, { ...props });
}
function StartedBoardToolRow({ toolName, block, inspect, t }) {
    const [open, setOpen] = useState(false);
    const toggle = useCallback(() => { setOpen(value => !value); }, []);
    const settled = 'kind' in block;
    const state = !settled ? 'running'
        : block.error?.code === 'interrupted' ? 'stopped'
            : block.isError || isStoppedMeta(block.meta) ? 'error'
                : 'ok';
    const output = resultText(block);
    const summary = state === 'running' ? runningSummary(toolName, t) : settledSummary(toolName, state, output, t);
    const args = argsText(toolName, block, t);
    const title = titleFor(toolName, t);
    const status = stateStatus(state, t);
    return (_jsxs("div", { className: css.card, "data-inspect-scope": true, "data-tool": toolName, "data-state": state, children: [status.length > 0 ? _jsx("span", { className: css.visuallyHidden, children: status }) : null, _jsx(DisclosureRow, { icon: BOARD_ICON, title: title, running: state === 'running', open: open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: toggle, collapsedContent: (_jsxs(_Fragment, { children: [_jsx("span", { className: css.dot, "data-shimmer-decoration": true, "aria-hidden": true }), _jsx("span", { className: css.summary, children: _jsx(TextShimmer, { children: summary }) })] })), children: _jsxs("div", { className: css.body, "data-swarm-board-body": "", children: [args.length > 0 ? _jsx("p", { className: css.args, children: args }) : null, output !== null
                            ? _jsx("pre", { className: css.pre, "data-error": state === 'error' ? '' : undefined, children: output })
                            : _jsx("p", { className: css.muted, children: t('board.noOutput') }), inspect !== undefined ? _jsx(InspectButton, { label: t('board.inspect'), onClick: inspect }) : null] }) })] }));
}
//# sourceMappingURL=SwarmBoardToolRow.js.map