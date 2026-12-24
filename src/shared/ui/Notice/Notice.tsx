import type { NoticeData } from '@/entities/conversation'
import { cx } from '@/shared/lib'
import { DatabaseIcon, WarningIcon } from '../icons'
import styles from './Notice.module.css'

export default function Notice({ notice }: { notice: NoticeData }) {
  const isWarning = notice.kind === 'warning'
  return (
    <div className={cx(styles.notice, isWarning ? styles.warning : styles.info)} role={isWarning ? 'alert' : 'note'}>
      {isWarning ? <WarningIcon size={18} /> : <DatabaseIcon size={18} />}
      <span>{notice.text}</span>
    </div>
  )
}
