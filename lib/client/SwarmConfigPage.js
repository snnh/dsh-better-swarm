import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Swarm live configuration page for the Plugins row. @module @snnh/dsh-better-swarm/client/SwarmConfigPage */
import { useId } from 'react';
import { SettingsForm, Switch } from '@deepseek-ai/dsh-client-ui-primitives';
const section = { display: 'grid', gap: 14, marginBottom: 18 };
const fieldStyle = { display: 'grid', gap: 2 };
const label = { fontSize: 12, opacity: 0.75 };
const input = { width: '100%', boxSizing: 'border-box' };
const hint = { fontSize: 11, opacity: 0.65 };
const toggleRow = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 };
const invalid = { color: 'var(--dsw-alias-state-error-primary, #c0392b)', fontSize: 11 };
/**
 * Render the Swarm configuration row page or its one-line summary.
 * @param props - locale copy, the page snapshot, and its edit/save actions.
 * @returns the summary sentence or the editable form.
 */
export function SwarmConfigPage(props) {
    const { t } = props;
    const state = props.useSwarmConfig(snapshot => snapshot);
    const headingId = useId();
    if (props.view === 'summary')
        return t('config.summary', { concurrency: state.effective.maxConcurrentMembers ?? 4 });
    const numberInput = (field, titleKey, hintKey, min) => (_jsxs("label", { style: fieldStyle, children: [_jsx("span", { style: label, children: t(titleKey) }), _jsx("input", { style: input, type: "number", min: min, value: state[field].text, placeholder: field === 'memberMaxTurns' ? t('config.placeholder') : undefined, "aria-invalid": state[field].invalid || undefined, onChange: event => { props.edit(field, event.target.value); } }), _jsx("span", { style: hint, children: t(hintKey) }), state[field].invalid ? _jsx("span", { style: invalid, children: t('config.invalid') }) : null] }, field));
    const toggle = (field, titleKey, hintKey) => (_jsxs("div", { style: toggleRow, children: [_jsxs("div", { style: fieldStyle, children: [_jsx("span", { style: label, children: t(titleKey) }), _jsx("span", { style: hint, children: t(hintKey) })] }), _jsx(Switch, { checked: state[field].text === 'true', label: t(titleKey), onChange: (next) => { props.edit(field, next ? 'true' : 'false'); } })] }, field));
    return (_jsx(SettingsForm, { labels: {
            unavailable: t('config.unavailable'),
            readOnly: t('config.notWritable'),
            saveFailed: t('config.saveFailed'),
            save: t('config.save'),
            saving: t('config.saving'),
        }, state: state, onSave: props.save, onDiscard: props.discard, children: _jsxs("section", { style: section, "aria-labelledby": `${headingId}-description`, children: [_jsx("p", { id: `${headingId}-description`, style: hint, children: t('config.description') }), numberInput('maxConcurrentMembers', 'config.concurrency', 'config.concurrencyHint', 1), numberInput('maxMembers', 'config.maxMembers', 'config.maxMembersHint', 2), numberInput('memberMaxTurns', 'config.memberMaxTurns', 'config.memberMaxTurnsHint', 1), toggle('synthesisEnabled', 'config.synthesisEnabled', 'config.synthesisEnabledHint'), toggle('systemPromptEnabled', 'config.systemPromptEnabled', 'config.systemPromptEnabledHint')] }) }));
}
//# sourceMappingURL=SwarmConfigPage.js.map