import { PageHeader, ScrollArea } from '@/shared/ui'
import { selectIsAdmin } from '@/entities/user'
import { useAppSelector } from '@/shared/lib/redux'
import AccessDenied from './AccessDenied'
import DataUpload from './DataUpload'
import styles from './DataPage.module.css'

export default function DataPage() {
  const isAdmin = useAppSelector(selectIsAdmin)
  return (
    <>
      <PageHeader title="Данные" right={<span className={styles.hint}>HR-аналитика</span>} />
      <ScrollArea>
        <div className={styles.page}>
          <h2 className={isAdmin ? styles.heading : styles.headingDenied}>Данные</h2>
          {isAdmin ? (
            <>
              <p className={styles.lead}>Управление актуальными HR-показателями для анализа.</p>
              <DataUpload />
            </>
          ) : (
            <AccessDenied />
          )}
        </div>
      </ScrollArea>
    </>
  )
}
