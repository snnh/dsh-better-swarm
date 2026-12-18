import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Session model-menu switch for Swarm mode. @module @snnh/dsh-swarm/client/SwarmModeToggle */
import { useCallback, useState } from 'react';
const STYLES = `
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
export function SwarmModeToggle(props) {
    const addressedChild = props.useSession(snapshot => snapshot.subagent !== null);
    const listedChild = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent');
    if (addressedChild || listedChild)
        return null;
    return _jsx(RootSwarmModeToggle, { ...props });
}
function RootSwarmModeToggle({ useProjection, sessionId, locked, reportFailure, selectSwarmMode, t }) {
    const view = useProjection('swarm');
    const [pending, setPending] = useState(false);
    const select = useCallback((next) => {
        if (locked || pending)
            return;
        setPending(true);
        void selectSwarmMode(sessionId, next).then((failure) => {
            if (failure !== null)
                reportFailure(t('mode.failed', { message: failure }));
        }, (error) => {
            reportFailure(t('mode.failed', { message: error instanceof Error ? error.message : String(error) }));
        }).finally(() => { setPending(false); });
    }, [locked, pending, reportFailure, selectSwarmMode, sessionId, t]);
    if (view === undefined)
        return null;
    const enabled = view.mode;
    const disabled = locked || pending;
    return (_jsxs("button", { type: "button", role: "switch", "aria-checked": enabled, "aria-label": t('mode.label'), title: t('mode.description'), className: "dsh-swarm-mode-row", "data-checked": enabled, disabled: disabled, onClick: () => { select(!enabled); }, children: [_jsx("style", { children: STYLES }), _jsx("span", { className: "dsh-swarm-mode-label", children: t('mode.label') }), _jsxs("span", { className: "dsh-swarm-mode-side", children: [_jsx("span", { className: "dsh-swarm-mode-state", children: pending ? t('mode.pending') : t(enabled ? 'mode.on' : 'mode.off') }), _jsx("span", { className: "dsh-swarm-mode-track", "aria-hidden": "true", children: _jsx("span", { className: "dsh-swarm-mode-thumb" }) })] })] }));
}
//# sourceMappingURL=SwarmModeToggle.js.map