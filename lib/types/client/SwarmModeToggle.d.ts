import type { PropsLocale, PropsRuntime, InjectFace } from '@deepseek-ai/dsh-client-ui-slots/client';
import type { NS } from './locales.ts';
/** Host action face injected into the model-menu Swarm pane. */
export interface SwarmModePaneInjected {
    /** Save the root Session selection through the `/swarm` command. */
    selectSwarmMode: (enabled: boolean) => Promise<string | null>;
}
/** Full props of the model-menu Swarm summary row. */
export type SwarmModeToggleProps = PropsRuntime<'conversation.input.model.options'> & PropsLocale<typeof NS>;
/** Full props of the model-menu Swarm settings pane. */
export type SwarmModePaneProps = PropsRuntime<'conversation.input.model.pane'> & PropsLocale<typeof NS> & InjectFace<SwarmModePaneInjected>;
/**
 * Show the saved Swarm state and open its settings without changing the mode.
 * @param props - Session projection, pane navigation, and locale.
 * @returns the summary row for a root Session.
 */
export declare function SwarmModeToggle(props: SwarmModeToggleProps): import("react").JSX.Element | null;
/**
 * Present the explanation and persisted Swarm switch for a root Session.
 * @param props - Session projections, mode operations, menu dismissal, and locale.
 * @returns the settings pane content when its projection is available.
 */
export declare function SwarmModePane(props: SwarmModePaneProps): import("react").JSX.Element | null;
//# sourceMappingURL=SwarmModeToggle.d.ts.map