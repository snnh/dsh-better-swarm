/** Session panel Swarm activity icon and expanded board view. @module @snnh/dsh-swarm/client/SwarmPanel */
import type { ReactNode } from 'react'
import { IconAgentsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SwarmBoardSnapshot, SwarmPostSnapshot } from '../swarm-types.ts'
import type {} from '../projection-types.ts'
import type { NS } from './locales.ts'
import { clipText, memberStatusLabel, postKindLabel } from './swarm-activities.ts'

/** Full props of the expanded Swarm activity item content slot. */
export type SwarmActivityContentProps = PropsRuntime<'conversation.session.panel.activity.item.content'> & PropsLocale<typeof NS>

const STYLES = `
.dsh-swarm-panel { display: flex; flex-direction: column; gap: 10px; padding: 4px 6px 8px 30px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-swarm-panel-section { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.dsh-swarm-panel-heading { font-size: 11px; font-weight: 500; line-height: 16px; color: var(--dsw-alias-label-caption); text-transform: uppercase; letter-spacing: 0.04em; }
.dsh-swarm-panel-member { display: flex; flex-direction: column; gap: 1px; padding: 5px 8px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-1); }
.dsh-swarm-panel-member-head { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.dsh-swarm-panel-name { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-swarm-panel-tags { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-swarm-panel-status { flex: none; font-size: 11px; line-height: 16px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsh-swarm-panel-status[data-status="completed"] { color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-state-success-tertiary); }
.dsh-swarm-panel-status[data-status="started"], .dsh-swarm-panel-status[data-status="queued"] { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); }
.dsh-swarm-panel-status[data-status="failed"] { color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-state-error-secondary); }
.dsh-swarm-panel-status[data-status="aborted"] { color: var(--dsw-alias-state-warn-label); background: var(--dsw-alias-state-warn-tertiary); }
.dsh-swarm-panel-task { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-swarm-panel-reason { color: var(--dsw-alias-state-error-primary); font-size: 11px; line-height: 16px; }
.dsh-swarm-panel-post { display: flex; flex-direction: column; gap: 1px; padding: 5px 8px; border-left: 2px solid var(--dsw-alias-border-l3); }
.dsh-swarm-panel-post[data-kind="decision"] { border-left-color: var(--dsw-alias-state-business-primary); }
.dsh-swarm-panel-post[data-kind="blocker"] { border-left-color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-panel-post[data-kind="request"], .dsh-swarm-panel-post[data-kind="question"] { border-left-color: var(--dsw-alias-state-warn-primary); }
.dsh-swarm-panel-post-meta { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.dsh-swarm-panel-post-from { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-swarm-panel-post-kind { color: var(--dsw-alias-label-secondary); }
.dsh-swarm-panel-post-text { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; white-space: pre-wrap; }
.dsh-swarm-panel-private { color: var(--dsw-alias-state-warn-label); }
.dsh-swarm-panel-empty { color: var(--dsw-alias-label-tertiary); font-style: italic; }
.dsh-swarm-panel-pre { margin: 0; padding: 8px 10px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-code-block-small); white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-swarm-panel-failure { color: var(--dsw-alias-state-error-primary); }
.dsh-swarm-panel-summary { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-swarm-panel-details { min-width: 0; }
.dsh-swarm-panel-details summary { cursor: pointer; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 18px; }
`

const MAX_PANEL_POSTS = 10
const MAX_PREVIEW_CHARS = 2000

function timeLabel(ts: string): string {
  const date = new Date(ts)
  if (Number.isNaN(date.getTime())) return ts
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
}

function MemberRow({ member, t }: { member: SwarmBoardSnapshot['members'][number]; t: SwarmActivityContentProps['t'] }) {
  const tags = [member.preset, member.role, `${member.provider}/${member.model}`]
    .filter((part): part is string => part !== undefined && part.length > 0)
  return (
    <div className="dsh-swarm-panel-member" data-swarm-member={member.name}>
      <div className="dsh-swarm-panel-member-head">
        <span className="dsh-swarm-panel-name">{`${member.index}. ${member.name}`}</span>
        <span className="dsh-swarm-panel-status" data-status={member.status}>{memberStatusLabel(member.status, t)}</span>
        {tags.length > 0 ? <span className="dsh-swarm-panel-tags">{tags.join(' · ')}</span> : null}
      </div>
      <span className="dsh-swarm-panel-task">{clipText(member.taskExcerpt, 200)}</span>
      {member.reason !== undefined && member.reason.length > 0
        ? <span className="dsh-swarm-panel-reason">{clipText(member.reason, 300)}</span>
        : null}
    </div>
  )
}

function PostRow({ post, t }: { post: SwarmPostSnapshot; t: SwarmActivityContentProps['t'] }) {
  return (
    <div className="dsh-swarm-panel-post" data-kind={post.kind} data-swarm-post={post.id}>
      <div className="dsh-swarm-panel-post-meta">
        <span className="dsh-swarm-panel-post-from">{post.from}</span>
        <span className="dsh-swarm-panel-post-kind">{postKindLabel(post.kind, t)}</span>
        {post.to !== undefined ? <span className="dsh-swarm-panel-private">{t('activity.privateTo', { name: post.to })}</span> : null}
        {post.priority === 'high' ? <span className="dsh-swarm-panel-private">{t('activity.priorityHigh')}</span> : null}
        <span>{post.replyTo === undefined ? timeLabel(post.ts) : `↳ ${post.replyTo} · ${timeLabel(post.ts)}`}</span>
      </div>
      <span className="dsh-swarm-panel-post-text">{post.text}</span>
    </div>
  )
}

function BoardDetails({ board, t }: { board: SwarmBoardSnapshot; t: SwarmActivityContentProps['t'] }) {
  const recent = board.posts.slice(-MAX_PANEL_POSTS)
  const omitted = board.posts.length - recent.length
  const synthesis = board.synthesis
  const report = synthesis?.report
  return (
    <div className="dsh-swarm-panel" data-swarm-board={board.id}>
      <style>{STYLES}</style>
      <section className="dsh-swarm-panel-section">
        <div className="dsh-swarm-panel-heading">{t('activity.members')}</div>
        {board.members.map(member => <MemberRow key={member.name} member={member} t={t} />)}
      </section>
      <section className="dsh-swarm-panel-section">
        <div className="dsh-swarm-panel-heading">{`${t('activity.posts')} · ${board.posts.length}`}</div>
        {omitted > 0 ? <span className="dsh-swarm-panel-summary">{t('activity.morePosts', { count: omitted })}</span> : null}
        {recent.length === 0 ? <span className="dsh-swarm-panel-empty">{t('activity.noPosts')}</span> : null}
        {recent.map(post => <PostRow key={post.id} post={post} t={t} />)}
      </section>
      {synthesis !== undefined ? (
        <section className="dsh-swarm-panel-section">
          <div className="dsh-swarm-panel-heading">{t('activity.synthesis')}</div>
          {synthesis.status === 'completed' && report !== undefined ? (
            <>
              <pre className="dsh-swarm-panel-pre">{clipText(report, MAX_PREVIEW_CHARS)}</pre>
              {synthesis.truncated === true || report.length > MAX_PREVIEW_CHARS ? <span className="dsh-swarm-panel-summary">{t('activity.synthesisTruncated')}</span> : null}
            </>
          ) : synthesis.status === 'failed' ? (
            <span className="dsh-swarm-panel-failure">{t('activity.synthesisFailed', { message: clipText(synthesis.error ?? 'unknown error', 300) })}</span>
          ) : null}
        </section>
      ) : null}
      {board.digest !== undefined ? (
        <details className="dsh-swarm-panel-details">
          <summary>{t('activity.digest')}</summary>
          <pre className="dsh-swarm-panel-pre">{clipText(board.digest, MAX_PREVIEW_CHARS)}</pre>
        </details>
      ) : null}
    </div>
  )
}

/** Render the expanded Swarm board or projection failure. */
export function SwarmActivityContent({ itemId, useProjection, t }: SwarmActivityContentProps): ReactNode {
  const view = useProjection('swarm')
  if (view === undefined) return null
  if (itemId === '__swarm_failure__') {
    if (view.failure === undefined) return null
    return <div className="dsh-swarm-panel" data-swarm-failure=""><style>{STYLES}</style><span className="dsh-swarm-panel-failure">{t('activity.failure', { message: view.failure })}</span></div>
  }
  const board = view.swarms.find(candidate => candidate.id === itemId)
  if (board === undefined) return null
  return <BoardDetails board={board} t={t} />
}

/** Small Swarm glyph used by the Session panel and island. */
export function SwarmActivityIcon(): ReactNode {
  return <IconAgentsOutlineRegular size={16} />
}
