import type { PropsLocale, PropsRuntime, InjectFace } from '@deepseek-ai/dsh-client-ui-slots/client';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { NS } from './locales.ts';
/** Host action face injected into the model-menu Swarm switch. */
export interface SwarmModeInjected {
    /** Save one root Session selection through the `/swarm` command. */
    selectSwarmMode: (sessionId: SessionId, enabled: boolean) => Promise<string | null>;
}
/** Full props of the model-menu Swarm switch. */
export type SwarmModeToggleProps = PropsRuntime<'conversation.input.model.options'> & PropsLocale<typeof NS> & InjectFace<SwarmModeInjected>;
/** Render the root-Session Swarm switch inside the model menu. */
export declare function SwarmModeToggle(props: SwarmModeToggleProps): import("react").JSX.Element | null;
//# sourceMappingURL=SwarmModeToggle.d.ts.map