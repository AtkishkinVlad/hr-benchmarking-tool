import { PageHeader, ScrollArea } from '@/shared/ui'
import CreateUserCard from './CreateUserCard'
import ResetPasswordCard from './ResetPasswordCard'
import PromoteAdminCard from './PromoteAdminCard'
import styles from './UsersPage.module.css'

export default function UsersPage() {
  return (
    <>
      <PageHeader title="Пользователи" right={<span className={styles.hint}>HR-аналитика</span>} />
      <ScrollArea>
        <div className={styles.page}>
          <h2 className={styles.heading}>Пользователи</h2>
          <p className={styles.lead}>Создавайте пользователей, обновляйте пароли и назначайте администраторов.</p>

          <div className={styles.grid}>
            <CreateUserCard className={styles.create} />
            <div className={styles.column}>
              <PromoteAdminCard />
              <ResetPasswordCard className={styles.reset} />
            </div>
          </div>
        </div>
      </ScrollArea>
    </>
  )
}
