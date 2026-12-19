/** Client controller for the live Swarm configuration page. @module @snnh/dsh-better-swarm/client/swarm-config */
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import { SettingsFormModel } from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  SettingsFieldSpec,
  SettingsFieldState,
  SettingsFormActions,
  SettingsFormScope,
  SettingsFormShell,
} from '@deepseek-ai/dsh-client-ui-primitives'

/** Live settings namespace edited by the Swarm configuration page (the Loader row id). */
export const SWARM_CONFIG_NS = 'swarm'

/** This package's npm name; the `plugins.row.config` key is derived from it. */
export const PACKAGE_NAME = '@snnh/dsh-better-swarm'

/** `plugins.row.config` key: `<package name>#<row id>`. */
export const ROW_CONFIG_KEY = `${PACKAGE_NAME}#${SWARM_CONFIG_NS}`

/** The live-editable fields of the Swarm configuration. */
export interface SwarmConfigSettings {
  maxConcurrentMembers?: number
  maxMembers?: number
  memberMaxTurns?: number
  synthesisEnabled?: boolean
  systemPromptEnabled?: boolean
}

/** Current drafts and the shared form status. */
export interface SwarmConfigFormState extends SettingsFormShell {
  readonly maxConcurrentMembers: SettingsFieldState
  readonly maxMembers: SettingsFieldState
  readonly memberMaxTurns: SettingsFieldState
  readonly synthesisEnabled: SettingsFieldState
  readonly systemPromptEnabled: SettingsFieldState
  /** Effective values as the Host resolved them, for the summary line. */
  readonly effective: SwarmConfigSettings
}

/** Registration-side form observable and edit callbacks. */
export interface SwarmConfigPageFace extends SettingsFormActions {
  hooks: { swarmConfig: SnapshotStore<SwarmConfigFormState> }
}

function numberField(field: keyof SwarmConfigSettings, min: number, max: number): SettingsFieldSpec {
  return {
    field,
    format: value => typeof value === 'number' ? String(value) : '',
    parse: (text) => {
      const trimmed = text.trim()
      if (trimmed === '') return { kind: 'clear' }
      const parsed = Number(trimmed)
      if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return undefined
      return { kind: 'set', value: parsed }
    },
  }
}

function booleanField(field: keyof SwarmConfigSettings): SettingsFieldSpec {
  return {
    field,
    format: value => value === true ? 'true' : 'false',
    parse: text => text === 'true' ? { kind: 'set', value: true } : text === 'false' ? { kind: 'set', value: false } : undefined,
  }
}

const FIELDS: readonly SettingsFieldSpec[] = [
  numberField('maxConcurrentMembers', 1, 64),
  numberField('maxMembers', 2, 64),
  numberField('memberMaxTurns', 1, 1000),
  booleanField('synthesisEnabled'),
  booleanField('systemPromptEnabled'),
]

/** Stages Swarm configuration edits until the reader saves them. */
export class SwarmConfigPageController {
  private readonly form: SettingsFormModel<SwarmConfigSettings>
  private readonly state: SnapshotStore<SwarmConfigFormState>

  /** @param scope - Host-backed configuration form of the Swarm row. */
  constructor(private readonly scope: SettingsFormScope<SwarmConfigSettings>) {
    this.form = new SettingsFormModel(scope, [...FIELDS])
    this.state = this.form.bind(() => ({
      ...this.form.shell(),
      maxConcurrentMembers: this.form.field('maxConcurrentMembers'),
      maxMembers: this.form.field('maxMembers'),
      memberMaxTurns: this.form.field('memberMaxTurns'),
      synthesisEnabled: this.form.field('synthesisEnabled'),
      systemPromptEnabled: this.form.field('systemPromptEnabled'),
      effective: this.scope.getSnapshot().value ?? {},
    }))
  }

  /** The renderer face for the Swarm configuration row page. */
  inject(): SwarmConfigPageFace {
    return { hooks: { swarmConfig: this.state }, ...this.form.actions() }
  }

  /** Release the accepted-value subscription. */
  dispose(): void { this.form.dispose() }
}
