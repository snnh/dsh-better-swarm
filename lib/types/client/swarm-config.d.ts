/** Client controller for the live Swarm configuration page. @module @snnh/dsh-better-swarm/client/swarm-config */
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store';
import type { SettingsFieldState, SettingsFormActions, SettingsFormScope, SettingsFormShell } from '@deepseek-ai/dsh-client-ui-primitives';
/** Live settings namespace edited by the Swarm configuration page (the Loader row id). */
export declare const SWARM_CONFIG_NS = "swarm";
/** This package's npm name; the `plugins.row.config` key is derived from it. */
export declare const PACKAGE_NAME = "@snnh/dsh-better-swarm";
/** `plugins.row.config` key: `<package name>#<row id>`. */
export declare const ROW_CONFIG_KEY = "@snnh/dsh-better-swarm#swarm";
/** The live-editable fields of the Swarm configuration. */
export interface SwarmConfigSettings {
    maxConcurrentMembers?: number;
    maxMembers?: number;
    memberMaxTurns?: number;
    synthesisEnabled?: boolean;
    systemPromptEnabled?: boolean;
}
/** Current drafts and the shared form status. */
export interface SwarmConfigFormState extends SettingsFormShell {
    readonly maxConcurrentMembers: SettingsFieldState;
    readonly maxMembers: SettingsFieldState;
    readonly memberMaxTurns: SettingsFieldState;
    readonly synthesisEnabled: SettingsFieldState;
    readonly systemPromptEnabled: SettingsFieldState;
    /** Effective values as the Host resolved them, for the summary line. */
    readonly effective: SwarmConfigSettings;
}
/** Registration-side form observable and edit callbacks. */
export interface SwarmConfigPageFace extends SettingsFormActions {
    hooks: {
        swarmConfig: SnapshotStore<SwarmConfigFormState>;
    };
}
/** Stages Swarm configuration edits until the reader saves them. */
export declare class SwarmConfigPageController {
    private readonly scope;
    private readonly form;
    private readonly state;
    /** @param scope - Host-backed configuration form of the Swarm row. */
    constructor(scope: SettingsFormScope<SwarmConfigSettings>);
    /** The renderer face for the Swarm configuration row page. */
    inject(): SwarmConfigPageFace;
    /** Release the accepted-value subscription. */
    dispose(): void;
}
//# sourceMappingURL=swarm-config.d.ts.map