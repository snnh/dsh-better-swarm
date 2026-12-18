/** Session panel Swarm activity icon and expanded board view. @module @snnh/dsh-better-swarm/client/SwarmPanel */
import type { ReactNode } from 'react';
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client';
import type { NS } from './locales.ts';
/** Full props of the expanded Swarm activity item content slot. */
export type SwarmActivityContentProps = PropsRuntime<'conversation.session.panel.activity.item.content'> & PropsLocale<typeof NS>;
/** Render the expanded Swarm board or projection failure. */
export declare function SwarmActivityContent({ itemId, useProjection, t }: SwarmActivityContentProps): ReactNode;
/** Small Swarm glyph used by the Session panel and island. */
export declare function SwarmActivityIcon(): ReactNode;
//# sourceMappingURL=SwarmPanel.d.ts.map