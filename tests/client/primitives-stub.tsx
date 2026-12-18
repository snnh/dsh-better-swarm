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
