import PageHeader from '../../components/PageHeader/PageHeader'
import ScrollArea from '../../components/ScrollArea/ScrollArea'
import { selectIsAdmin } from '../../store/authSlice'
import { useAppSelector } from '../../store/hooks'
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
