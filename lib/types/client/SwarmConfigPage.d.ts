import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client';
import type { NS } from './locales.ts';
import type { SwarmConfigPageFace } from './swarm-config.ts';
/** Props the Plugins page injects into the Swarm configuration page. */
export type SwarmConfigPageProps = PropsRuntime<'plugins.row.config'> & PropsLocale<typeof NS> & InjectFace<SwarmConfigPageFace>;
/**
 * Render the Swarm configuration row page or its one-line summary.
 * @param props - locale copy, the page snapshot, and its edit/save actions.
 * @returns the summary sentence or the editable form.
 */
export declare function SwarmConfigPage(props: SwarmConfigPageProps): string | import("react").JSX.Element;
//# sourceMappingURL=SwarmConfigPage.d.ts.map