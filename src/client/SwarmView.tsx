/** Main Conversation tab listing every Swarm board of the current Session. @module @snnh/dsh-better-swarm/client/SwarmView */
import type { ReactNode } from 'react'
import { IconAgentsOutlineRegular, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SwarmBoardSnapshot } from '../swarm-types.ts'
import type {} from '../projection-types.ts'
import type { NS } from './locales.ts'
import { auditEventLabel, clipText, memberStatusLabel, postKindLabel, shortSwarmId } from './swarm-activities.ts'
import css from './SwarmView.module.css'

/** Actions injected into the Swarm Conversation view. */
export interface SwarmViewInjected {
  /** Open one child Session transcript in the main view. */
  openTranscript: (childId: string) => void
}

/** Full props of the Swarm Conversation view. */
export type SwarmViewProps = PropsRuntime<'conversation.view'> & PropsLocale<typeof NS> & InjectFace<SwarmViewInjected>

const MAX_POSTS = 20
const MAX_PREVIEW_CHARS = 4000

function BoardCard({ board, t, openTranscript }: { board: SwarmBoardSnapshot; t: SwarmViewProps['t']; openTranscript: (childId: string) => void }) {
  const synthesis = board.synthesis
  const report = synthesis?.report
  const { copied, onCopy } = useClipboardCopy(report ?? '')
  const recent = board.posts.slice(-MAX_POSTS)
  const omitted = board.posts.length - recent.length
  const audit = board.audit ?? []
  return (
    <section className={css.board} data-swarm-board={board.id}>
      <header className={css.boardHead}>
        <IconAgentsOutlineRegular size={16} />
        <span className={css.boardTitle}>{t('tool.title')}</span>
        <span className={css.boardId}>{shortSwarmId(board.id)}</span>
        {board.outcome !== undefined ? <span className={css.badge} data-outcome={board.outcome}>{board.outcome}</span> : null}
      </header>
      <div className={css.section}>
        <div className={css.heading}>{t('view.members')}</div>
        {board.members.map((member) => {
          const tags = [member.preset, member.role, `${member.provider}/${member.model}`].filter((part): part is string => part !== undefined && part.length > 0)
          return (
            <div className={css.member} key={member.name}>
              <div className={css.memberHead}>
                <span className={css.name}>{`${member.index}. ${member.name}`}</span>
                <span className={css.status}>{memberStatusLabel(member.status, t)}</span>
                {tags.length > 0 ? <span className={css.tags}>{tags.join(' · ')}</span> : null}
                {member.turns !== undefined || member.toolsUsed !== undefined
                  ? <span className={css.tags}>{t('activity.progressDetail', { turns: member.turns ?? 0, tools: member.toolsUsed ?? 0 })}</span>
                  : null}
                {member.childId !== undefined
                  ? <button type="button" className={css.linkButton} onClick={() => { openTranscript(member.childId ?? '') }}>{t('view.openTranscript')}</button>
                  : null}
              </div>
              <span className={css.task}>{clipText(member.taskExcerpt, 200)}</span>
              {member.reason !== undefined && member.reason.length > 0 ? <span className={css.reason}>{clipText(member.reason, 300)}</span> : null}
            </div>
          )
        })}
      </div>
      <div className={css.section}>
        <div className={css.heading}>{`${t('view.posts')} · ${board.posts.length}`}</div>
        {omitted > 0 ? <span className={css.summary}>{t('activity.morePosts', { count: omitted })}</span> : null}
        {recent.length === 0 ? <span className={css.summary}>{t('view.noPosts')}</span> : null}
        {recent.map(post => (
          <div className={css.post} key={post.id} data-kind={post.kind}>
            <div className={css.postMeta}>
              <span className={css.name}>{post.from}</span>
              <span>{postKindLabel(post.kind, t)}</span>
              {post.to !== undefined ? <span>{t('activity.privateTo', { name: post.to })}</span> : null}
              {post.priority === 'high' ? <span>{t('activity.priorityHigh')}</span> : null}
            </div>
            <span className={css.postText}>{clipText(post.text, 2000)}</span>
          </div>
        ))}
      </div>
      {synthesis !== undefined ? (
        <div className={css.section}>
          <div className={css.heading}>{t('view.synthesis')}</div>
          {synthesis.status === 'completed' ? (
            <>
              {report !== undefined ? <pre className={css.pre}>{clipText(report, MAX_PREVIEW_CHARS)}</pre> : <span className={css.summary}>{t('activity.noReport')}</span>}
              <div className={css.metaRow}>
                {synthesis.turns !== undefined || synthesis.usage !== undefined
                  ? <span className={css.summary}>{t('activity.synthesisMeta', { turns: synthesis.turns ?? 1, input: synthesis.usage?.inputTokens ?? 0, output: synthesis.usage?.outputTokens ?? 0 })}</span>
                  : null}
                {report !== undefined ? <button type="button" className={css.linkButton} onClick={onCopy}>{copied ? t('view.copied') : t('view.copyReport')}</button> : null}
              </div>
            </>
          ) : synthesis.status === 'running' ? (
            <span className={css.summary}>{t('activity.synthesisRunning')}</span>
          ) : (
            <span className={css.reason}>{t('activity.synthesisFailed', { message: clipText(synthesis.error ?? t('activity.unknownError'), 300) })}</span>
          )}
        </div>
      ) : null}
      {board.digest !== undefined ? (
        <details className={css.details}>
          <summary>{t('view.digest')}</summary>
          <pre className={css.pre}>{clipText(board.digest, MAX_PREVIEW_CHARS)}</pre>
        </details>
      ) : null}
      {audit.length > 0 ? (
        <details className={css.details}>
          <summary>{`${t('view.audit')} · ${audit.length}`}</summary>
          <div className={css.auditList}>
            {audit.map(entry => (
              <span key={entry.id} className={css.summary} data-audit-event={entry.event}>
                {`${auditEventLabel(entry, t)}${entry.reason === undefined ? '' : `: ${clipText(entry.reason, 200)}`}`}
              </span>
            ))}
          </div>
        </details>
      ) : null}
    </section>
  )
}

/**
 * Render every Swarm board of the current Session in the main Conversation view.
 * @param props - Swarm projection, child-transcript navigation, and locale.
 * @returns the board list, an empty notice, or a projection-failure notice.
 */
export function SwarmView({ useProjection, openTranscript, t }: SwarmViewProps): ReactNode {
  const view = useProjection('swarm')
  if (view === undefined) return <div className={css.root}><span className={css.summary}>{t('view.empty')}</span></div>
  return (
    <div className={css.root} data-swarm-view="">
      {view.failure !== undefined ? <span className={css.reason}>{t('activity.failure', { message: view.failure })}</span> : null}
      {view.swarms.length === 0 ? <span className={css.summary}>{t('view.empty')}</span> : null}
      {[...view.swarms].reverse().map(board => (
        <BoardCard key={board.id} board={board} t={t} openTranscript={openTranscript} />
      ))}
    </div>
  )
}
