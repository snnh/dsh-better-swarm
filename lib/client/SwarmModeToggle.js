import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Session model-menu summary and settings pane for Swarm mode. @module @snnh/dsh-better-swarm/client/SwarmModeToggle */
import { useCallback, useId, useState } from 'react';
import { IconChevronRightOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives';
import css from './SwarmModeToggle.module.css';
/**
 * Show the saved Swarm state and open its settings without changing the mode.
 * @param props - Session projection, pane navigation, and locale.
 * @returns the summary row for a root Session.
 */
export function SwarmModeToggle(props) {
    const addressedChild = props.useSession(snapshot => snapshot.subagent !== null);
    const listedChild = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent');
    if (addressedChild || listedChild)
        return null;
    return _jsx(RootSwarmModeSummary, { ...props });
}
function RootSwarmModeSummary({ useProjection, locked, openPane, t }) {
    const view = useProjection('swarm');
    if (view === undefined)
        return null;
    return (_jsxs("button", { type: "button", role: "menuitem", className: css.summary, "data-model-menu-pane": "swarm", disabled: locked, onClick: () => { openPane({ key: 'swarm', title: t('mode.label') }); }, children: [_jsx("span", { className: css.summaryLabel, children: t('mode.label') }), _jsx("span", { className: css.state, children: t(view.mode ? 'mode.on' : 'mode.off') }), _jsx(IconChevronRightOutlineRegular, { className: css.chevron, "aria-hidden": "true" })] }));
}
/**
 * Present the explanation and persisted Swarm switch for a root Session.
 * @param props - Session projections, mode operations, menu dismissal, and locale.
 * @returns the settings pane content when its projection is available.
 */
export function SwarmModePane(props) {
    const addressedChild = props.useSession(snapshot => snapshot.subagent !== null);
    const listedChild = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent');
    if (addressedChild || listedChild)
        return null;
    return _jsx(RootSwarmModePane, { ...props });
}
function RootSwarmModePane({ useProjection, locked, reportFailure, selectSwarmMode, t }) {
    const view = useProjection('swarm');
    const [pending, setPending] = useState(false);
    const descriptionId = useId();
    const select = useCallback((next) => {
        if (locked || pending)
            return;
        setPending(true);
        void selectSwarmMode(next).then((failure) => {
            if (failure !== null)
                reportFailure(t('mode.failed', { message: failure }));
        }, (error) => {
            reportFailure(t('mode.failed', { message: error instanceof Error ? error.message : String(error) }));
        }).finally(() => { setPending(false); });
    }, [locked, pending, reportFailure, selectSwarmMode, t]);
    if (view === undefined)
        return null;
    const enabled = view.mode;
    return (_jsxs("div", { className: css.pane, children: [_jsxs("div", { className: css.row, children: [_jsx("span", { className: css.label, children: t('mode.label') }), _jsx("span", { className: css.state, "aria-live": "polite", children: pending ? t('mode.pending') : t(enabled ? 'mode.on' : 'mode.off') }), _jsx(Switch, { className: css.toggle, checked: enabled, disabled: locked || pending, label: t('mode.label'), onChange: select, autoFocus: true, describedBy: descriptionId })] }), _jsx("p", { id: descriptionId, className: css.description, children: t('mode.description') })] }));
}
//# sourceMappingURL=SwarmModeToggle.js.map