import type { AssistantChatMessage, MessageAction, MessageActions } from '@/entities/conversation'
import { cx } from '@/shared/lib'
import { BookmarkIcon, Button, CheckIcon, ChevronRightIcon, CopyIcon, DatabaseIcon, Notice } from '@/shared/ui'
import AnalysisTable from '../AnalysisTable/AnalysisTable'
import AnalysisChart from '../AnalysisChart/AnalysisChart'
import { renderMarkdown } from './markdown'
import { useAnalysisReply } from './useAnalysisReply'
import { Author } from './PendingReply'
import styles from './AssistantMessage.module.css'

interface AnalysisReplyProperties {
  message: AssistantChatMessage
  actions: MessageActions
}

/**
Полноценный ответ аналитика: текст с markdown, таблица/график, заметка и действия.
*/
export default function AnalysisReply({ message, actions }: AnalysisReplyProperties) {
  const { busy, copied, runAction, copy, onToggleSave } = useAnalysisReply(message, actions)

  const isAsButtons = message.status === 'insufficient_data' || message.notice?.kind === 'warning'

  return (
    <div className={styles.message}>
      <Author />
      {message.meta && <div className={styles.meta}>{message.meta}</div>}
      {message.title && <h3 className={styles.title}>{message.title}</h3>}
      {message.text && (
        <div
          className={cx(styles.text, styles.markdown)}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(message.text) }}
        />
      )}
      {message.chart && <AnalysisChart chart={message.chart} />}
      {message.table && <AnalysisTable table={message.table} />}
      {message.notice && <Notice notice={message.notice} />}

      <div className={styles.actions}>
        {isAsButtons ? (
          <SuggestedActions message={message} busy={busy} runAction={runAction} />
        ) : (
          <UtilityActions message={message} busy={busy} copied={copied} onCopy={() => void copy()} onAction={runAction} onToggleSave={onToggleSave} />
        )}
      </div>
    </div>
  )
}

function SuggestedActions({ message, busy, runAction }: { message: AssistantChatMessage; busy: boolean; runAction: (a: MessageAction) => void }) {
  return (
    <>
      {message.actions.map((a) =>
        a.type === 'navigate' ? (
          <Button key={a.label} variant="ghost" onClick={() => runAction(a)}>
            <DatabaseIcon size={18} />
            {a.label}
          </Button>
        ) : (
          <Button key={a.label} disabled={busy} onClick={() => runAction(a)}>
            {a.label}
          </Button>
        ),
      )}
    </>
  )
}

interface UtilityActionsProperties {
  message: AssistantChatMessage
  busy: boolean
  copied: boolean
  onCopy: () => void
  onAction: (action: MessageAction) => void
  onToggleSave: (message: AssistantChatMessage) => void
}

function UtilityActions({ message, busy, copied, onCopy, onAction, onToggleSave }: UtilityActionsProperties) {
  return (
    <>
      <button type="button" className={styles.copy} onClick={onCopy}>
        {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
        {copied ? 'Скопировано' : 'Скопировать ответ'}
      </button>
      {message.actions.map((a) => (
        <button
          key={a.label}
          type="button"
          className={styles.link}
          disabled={a.type === 'ask' && busy}
          onClick={() => onAction(a)}
        >
          <ChevronRightIcon size={18} />
          {a.label}
        </button>
      ))}
      {message.apiId !== null && (
        <button
          type="button"
          className={cx(styles.save, message.isSaved && styles.saved)}
          aria-pressed={message.isSaved}
          title={message.isSaved ? 'Убрать из сохранённых' : 'Сохранить ответ'}
          aria-label={message.isSaved ? 'Убрать из сохранённых' : 'Сохранить ответ'}
          onClick={() => onToggleSave(message)}
        >
          <BookmarkIcon size={18} filled={message.isSaved} />
        </button>
      )}
    </>
  )
}
