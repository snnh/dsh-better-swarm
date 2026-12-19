/** Session panel Swarm activity icon and expanded board view. @module @snnh/dsh-better-swarm/client/SwarmPanel */
import type { ReactNode } from 'react'
import { IconAgentsOutlineRegular, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SwarmBoardSnapshot, SwarmPostSnapshot } from '../swarm-types.ts'
import type {} from '../projection-types.ts'
import type { NS } from './locales.ts'
import { auditEventLabel, clipText, memberStatusLabel, postKindLabel } from './swarm-activities.ts'
import css from './SwarmPanel.module.css'

/** Actions injected into the expanded Swarm activity content. */
export interface SwarmActivityInjected {
  /** Open one member's child Session transcript in the main view. */
  openTranscript?: (childId: string) => void
}

/** Full props of the expanded Swarm activity item content slot. */
export type SwarmActivityContentProps = PropsRuntime<'conversation.session.panel.activity.item.content'> & PropsLocale<typeof NS> & InjectFace<SwarmActivityInjected>

const MAX_PANEL_POSTS = 10
const MAX_PREVIEW_CHARS = 2000
const MAX_POST_CHARS = 2000

function timeLabel(ts: string, t: SwarmActivityContentProps['t']): string {
  const date = new Date(ts)
  if (Number.isNaN(date.getTime())) return ts
  return new Intl.DateTimeFormat(t('time.locale'), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

function MemberRow({ member, t, openTranscript }: { member: SwarmBoardSnapshot['members'][number]; t: SwarmActivityContentProps['t']; openTranscript?: (childId: string) => void }) {
  const tags = [member.preset, member.role, `${member.provider}/${member.model}`]
    .filter((part): part is string => part !== undefined && part.length > 0)
  const statusValue = ['queued', 'started', 'completed', 'failed', 'aborted'].includes(member.status) ? member.status : 'unknown'
  return (
    <div className={css.member} data-swarm-member={member.name}>
      <div className={css.memberHead}>
        <span className={css.name}>{`${member.index}. ${member.name}`}</span>
        <span className={css.status} data-status={statusValue}>{memberStatusLabel(member.status, t)}</span>
        {tags.length > 0 ? <span className={css.tags}>{tags.join(' · ')}</span> : null}
        {member.turns !== undefined || member.toolsUsed !== undefined
          ? <span className={css.tags}>{t('activity.progressDetail', { turns: member.turns ?? 0, tools: member.toolsUsed ?? 0 })}</span>
          : null}
        {member.childId !== undefined && openTranscript !== undefined
          ? <button type="button" className={css.linkButton} onClick={() => { openTranscript(member.childId ?? '') }}>{t('activity.openTranscript')}</button>
          : null}
      </div>
      <span className={css.task}>{clipText(member.taskExcerpt, 200)}</span>
      {member.reason !== undefined && member.reason.length > 0
        ? <span className={css.reason}>{clipText(member.reason, 300)}</span>
        : null}
    </div>
  )
}

function PostRow({ post, t }: { post: SwarmPostSnapshot; t: SwarmActivityContentProps['t'] }) {
  const time = timeLabel(post.ts, t)
  return (
    <div className={css.post} data-kind={post.kind} data-swarm-post={post.id}>
      <div className={css.postMeta}>
        <span className={css.postFrom}>{post.from}</span>
        <span className={css.postKind}>{postKindLabel(post.kind, t)}</span>
        {post.to !== undefined ? <span className={css.private}>{t('activity.privateTo', { name: post.to })}</span> : null}
        {post.priority === 'high' ? <span className={css.private}>{t('activity.priorityHigh')}</span> : null}
        <span>{post.replyTo === undefined ? time : `↳ ${post.replyTo} · ${time}`}</span>
      </div>
      <span className={css.postText}>{clipText(post.text, MAX_POST_CHARS)}</span>
    </div>
  )
}

function BoardDetails({ board, t, openTranscript }: { board: SwarmBoardSnapshot; t: SwarmActivityContentProps['t']; openTranscript?: ((childId: string) => void) | undefined }) {
  const recent = board.posts.slice(-MAX_PANEL_POSTS)
  const omitted = board.posts.length - recent.length
  const synthesis = board.synthesis
  const report = synthesis?.report
  const { copied, onCopy } = useClipboardCopy(report ?? '')
  const audit = board.audit ?? []
  return (
    <div className={css.panel} data-swarm-board={board.id}>
      <section className={css.section}>
        <div className={css.heading}>{t('activity.members')}</div>
        {board.members.map(member => <MemberRow key={member.name} member={member} t={t} {...(openTranscript === undefined ? {} : { openTranscript })} />)}
      </section>
      <section className={css.section}>
        <div className={css.heading}>{`${t('activity.posts')} · ${board.posts.length}`}</div>
        {omitted > 0 ? <span className={css.summary}>{t('activity.morePosts', { count: omitted })}</span> : null}
        {recent.length === 0 ? <span className={css.empty}>{t('activity.noPosts')}</span> : null}
        {recent.map(post => <PostRow key={post.id} post={post} t={t} />)}
      </section>
      {synthesis !== undefined ? (
        <section className={css.section}>
          <div className={css.heading}>{t('activity.synthesis')}</div>
          {synthesis.status === 'completed' && report !== undefined ? (
            <>
              <pre className={css.pre}>{clipText(report, MAX_PREVIEW_CHARS)}</pre>
              <div className={css.synthesisMeta}>
                {synthesis.turns !== undefined || synthesis.usage !== undefined
                  ? <span className={css.summary}>{t('activity.synthesisMeta', { turns: synthesis.turns ?? 1, input: synthesis.usage?.inputTokens ?? 0, output: synthesis.usage?.outputTokens ?? 0 })}</span>
                  : null}
                <button type="button" className={css.linkButton} onClick={onCopy}>{copied ? t('activity.copied') : t('activity.copyReport')}</button>
              </div>
              {synthesis.truncated === true || report.length > MAX_PREVIEW_CHARS ? <span className={css.summary}>{t('activity.synthesisTruncated')}</span> : null}
            </>
          ) : synthesis.status === 'running' ? (
            <span className={css.summary}>{t('activity.synthesisRunning')}</span>
          ) : synthesis.status === 'failed' ? (
            <span className={css.failure}>{t('activity.synthesisFailed', { message: clipText(synthesis.error ?? t('activity.unknownError'), 300) })}</span>
          ) : (
            <span className={css.empty}>{t('activity.noReport')}</span>
          )}
        </section>
      ) : null}
      {board.digest !== undefined ? (
        <details className={css.details}>
          <summary>{t('activity.digest')}</summary>
          <pre className={css.pre}>{clipText(board.digest, MAX_PREVIEW_CHARS)}</pre>
        </details>
      ) : null}
      {audit.length > 0 ? (
        <details className={css.details}>
          <summary>{`${t('activity.audit')} · ${audit.length}`}</summary>
          <div className={css.auditList}>
            {audit.map(entry => (
              <span key={entry.id} className={css.summary} data-audit-event={entry.event}>
                {`${timeLabel(entry.ts, t)} · ${auditEventLabel(entry, t)}${entry.reason === undefined ? '' : `: ${clipText(entry.reason, 200)}`}`}
              </span>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  )
}

/** Render the expanded Swarm board or projection failure. */
export function SwarmActivityContent({ itemId, useProjection, t, openTranscript }: SwarmActivityContentProps): ReactNode {
  const view = useProjection('swarm')
  if (view === undefined) return null
  if (itemId === '__swarm_failure__') {
    if (view.failure === undefined) return null
    return <div className={css.panel} data-swarm-failure=""><span className={css.failure}>{t('activity.failure', { message: view.failure })}</span></div>
  }
  const board = view.swarms.find(candidate => candidate.id === itemId)
  if (board === undefined) return null
  return <BoardDetails board={board} t={t} {...(openTranscript === undefined ? {} : { openTranscript })} />
}

/** Small Swarm glyph used by the Session panel and island. */
export function SwarmActivityIcon(): ReactNode {
  return <IconAgentsOutlineRegular size={16} />
}
