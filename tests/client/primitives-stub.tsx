/** Test-only stand-ins for DSH client primitives so component markup renders without the web module loader. */
import type { ReactNode } from 'react'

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
  children?: ReactNode
}) {
  return (
    <div data-disclosure-row="" data-open={props.open || undefined} data-expandable={props.expandOnRowClick || undefined} onClick={props.expandOnRowClick ? props.onToggle : undefined}>
      <span data-disclosure-title="">{props.title}</span>
      {props.icon}
      {props.collapsedContent}
      {props.open ? props.children : null}
    </div>
  )
}

export function TextShimmer(props: { children?: ReactNode; active?: boolean; className?: string }) {
  return <span className={props.className}>{props.children}</span>
}

export function InspectButton(props: { label: string; onClick: () => void }) {
  return <button type="button" onClick={props.onClick}>{props.label}</button>
}

export function IconAgentsOutlineRegular(props: { size?: number }) {
  return <svg data-icon="agents" width={props.size ?? 16} height={props.size ?? 16} aria-hidden="true" />
}
