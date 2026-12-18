/** Swarm Client plugin: mode switch, Session panel activity, and tool cards. @module @snnh/dsh-better-swarm/client */
import type { Context as ClientContext } from '@deepseek-ai/cordis';
import type { SwarmKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots/client' {
    interface LocaleNamespaceMap {
        /** Swarm Client copy. */
        swarm: SwarmKey;
    }
}
/** Browser services required by the Swarm Client plugin. */
export declare const inject: string[];
/**
 * Mount the Swarm Client UI: model-menu switch and pane, Session panel activity, and tool cards.
 * @param ctx - browser plugin context with slots and locale services.
 */
export declare function apply(ctx: ClientContext): void;
//# sourceMappingURL=index.d.ts.map