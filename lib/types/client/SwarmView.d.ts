/** Main Conversation tab listing every Swarm board of the current Session. @module @snnh/dsh-better-swarm/client/SwarmView */
import type { ReactNode } from 'react';
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client';
import type { NS } from './locales.ts';
/** Actions injected into the Swarm Conversation view. */
export interface SwarmViewInjected {
    /** Open one child Session transcript in the main view. */
    openTranscript: (childId: string) => void;
}
/** Full props of the Swarm Conversation view. */
export type SwarmViewProps = PropsRuntime<'conversation.view'> & PropsLocale<typeof NS> & InjectFace<SwarmViewInjected>;
/**
 * Render every Swarm board of the current Session in the main Conversation view.
 * @param props - Swarm projection, child-transcript navigation, and locale.
 * @returns the board list, an empty notice, or a projection-failure notice.
 */
export declare function SwarmView({ useProjection, openTranscript, t }: SwarmViewProps): ReactNode;
//# sourceMappingURL=SwarmView.d.ts.map