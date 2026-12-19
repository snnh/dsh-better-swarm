/** Test-only stand-ins for DSH client primitives so component markup renders without the web module loader. */
import type { KeyboardEvent, ReactNode } from 'react'

export function DisclosureRow(props: {
  icon: ReactNode
  title: string
  open: boolean
  expandable: boolean
  onToggle: () => void
  running?: boolean
  expandOnRowClick?: boolean
  keepContentWhenOpen?: boolean
  collapsedContent?: ReactNode
  className?: string | undefined
  children?: ReactNode
}) {
  const rowExpands = props.expandable && props.expandOnRowClick
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!rowExpands || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    props.onToggle()
  }
  return (
    <div className={props.className} data-disclosure-root="" data-open={props.open || undefined}>
      <div
        data-disclosure-row=""
        data-open={props.open || undefined}
        data-expandable={rowExpands || undefined}
        role={rowExpands ? 'button' : undefined}
        tabIndex={rowExpands ? 0 : undefined}
        aria-expanded={rowExpands ? props.open : undefined}
        onClick={rowExpands ? props.onToggle : undefined}
        onKeyDown={rowExpands ? onKeyDown : undefined}
      >
        <span data-disclosure-title="">{props.title}</span>
        {props.icon}
        <span data-shimmer={props.running || undefined}>
          {(props.keepContentWhenOpen || !props.open) ? props.collapsedContent : null}
        </span>
      </div>
      {props.open ? props.children : null}
    </div>
  )
}

export function TextShimmer(props: { children?: ReactNode; active?: boolean; className?: string; contentClassName?: string }) {
  return <span className={props.className} data-shimmer={props.active || undefined}>{props.children}</span>
}

export function InspectButton(props: { label: string; onClick: () => void }) {
  return <button type="button" onClick={props.onClick}>{props.label}</button>
}

export function Switch(props: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string | undefined
  className?: string | undefined
  autoFocus?: boolean
  describedBy?: string | undefined
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      aria-describedby={props.describedBy}
      title={props.title}
      disabled={props.disabled}
      autoFocus={props.autoFocus}
      className={props.className}
      onClick={() => { props.onChange(!props.checked) }}
    >
      <span data-switch-thumb="" />
    </button>
  )
}

export function IconAgentsOutlineRegular(props: { size?: number }) {
  return <svg data-icon="agents" width={props.size ?? 16} height={props.size ?? 16} aria-hidden="true" />
}

export function IconChevronRightOutlineRegular(props: { className?: string | undefined; size?: number }) {
  return <svg data-icon="chevron-right" className={props.className} width={props.size ?? 14} height={props.size ?? 14} aria-hidden="true" />
}

export function useClipboardCopy(text: string) {
  void text
  return { copied: false, onCopy: () => undefined }
}

export function SettingsForm(props: {
  labels: { unavailable: string; readOnly: string; saveFailed: string; save: string; saving: string }
  state: { available: boolean; writable: boolean; dirty: boolean; invalid: boolean; saving: boolean; failed: boolean }
  onSave: () => void
  onDiscard: () => void
  children?: ReactNode
}) {
  if (!props.state.available) return <p role="status">{props.labels.unavailable}</p>
  return (
    <div data-settings-form="">
      {!props.state.writable ? <p role="status">{props.labels.readOnly}</p> : null}
      {props.children}
      {props.state.failed ? <p role="status">{props.labels.saveFailed}</p> : null}
      <button type="button" disabled={!props.state.dirty || props.state.invalid || props.state.saving} onClick={props.onSave}>
        {props.state.saving ? props.labels.saving : props.labels.save}
      </button>
    </div>
  )
}

export class SettingsFormModel<T> {
  private readonly specs: Map<string, { field: string; format: (value: unknown) => string; parse: (text: string) => unknown }>
  private readonly staged = new Map<string, { text: string; clear: boolean }>()
  private readonly listeners = new Set<() => void>()
  constructor(private readonly scope: { getSnapshot: () => { status: string; value: T | undefined; writable: boolean; revision: number | undefined }; subscribe: (listener: () => void) => () => void; mutate: (ops: unknown[], revision?: number) => Promise<boolean> }, specs: Array<{ field: string; format: (value: unknown) => string; parse: (text: string) => unknown }>) {
    this.specs = new Map(specs.map(spec => [spec.field, spec]))
  }
  bind<S>(project: () => S) {
    let current = project()
    const listeners = new Set<() => void>()
    const publish = (): void => {
      current = project()
      for (const listener of [...listeners]) listener()
    }
    this.listeners.add(publish)
    return {
      getSnapshot: () => current,
      subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
      set: (next: S) => { current = next; for (const listener of [...listeners]) listener() },
    } as never
  }
  shell() {
    const snapshot = this.scope.getSnapshot()
    return { available: snapshot.status === 'ready', writable: snapshot.writable, dirty: this.staged.size > 0, invalid: false, saving: false, failed: false }
  }
  field(field: string) {
    const staged = this.staged.get(field)
    if (staged !== undefined) return { text: staged.text, overridden: true, invalid: false }
    const spec = this.specs.get(field)
    const value = (this.scope.getSnapshot().value as Record<string, unknown> | undefined)?.[field]
    return { text: spec === undefined ? '' : spec.format(value), overridden: false, invalid: false }
  }
  actions() {
    return {
      edit: (field: string, text: string) => { this.staged.set(field, { text, clear: false }); for (const listener of this.listeners) listener() },
      resetField: (field: string) => { this.staged.set(field, { text: '', clear: true }); for (const listener of this.listeners) listener() },
      save: () => { void this.save() },
      discard: () => { this.staged.clear(); for (const listener of this.listeners) listener() },
    }
  }
  async save(): Promise<void> {
    const ops: unknown[] = []
    for (const [field, staged] of this.staged) {
      if (staged.clear) ops.push({ op: 'unset', path: [field] })
      else {
        const spec = this.specs.get(field)
        const write = spec?.parse(staged.text) as { kind: string; value?: unknown } | undefined
        if (write?.kind === 'set') ops.push({ op: 'set', path: [field], value: write.value })
      }
    }
    if (ops.length === 0) return
    const landed = await this.scope.mutate(ops, this.scope.getSnapshot().revision)
    if (landed) this.staged.clear()
    for (const listener of this.listeners) listener()
  }
  dispose(): void { this.listeners.clear() }
}
