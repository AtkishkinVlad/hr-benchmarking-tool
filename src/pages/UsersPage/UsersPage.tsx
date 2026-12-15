import PageHeader from '../../components/PageHeader/PageHeader'
import ScrollArea from '../../components/ScrollArea/ScrollArea'
import { usersApi } from '../../api/usersApi'
import { describeUserError } from './errors'
import PasswordIssueCard from './PasswordIssueCard'
import PromoteAdminCard from './PromoteAdminCard'
import styles from './UsersPage.module.css'

const copiedNote = (copied: boolean) =>
  copied ? 'Пароль скопирован в буфер обмена.' : 'Не удалось скопировать пароль — скопируйте его вручную.'

export default function UsersPage() {
  return (
    <>
      <PageHeader title="Пользователи" right={<span className={styles.hint}>HR-аналитика</span>} />
      <ScrollArea>
        <div className={styles.page}>
          <h2 className={styles.heading}>Пользователи</h2>
          <p className={styles.lead}>Создавайте пользователей, обновляйте пароли и назначайте администраторов.</p>

          <div className={styles.grid}>
            <PasswordIssueCard
              className={styles.create}
              title="Новый пользователь"
              description="Укажите почту сотрудника и сгенерируйте пароль для входа."
              generateLabel="Сгенерировать пароль"
              generatedLabel="Сгенерированный пароль"
              submitLabel="Создать и скопировать пароль"
              hintIdle="Пароль можно перегенерировать до создания учётной записи."
              hintGenerated="После создания передайте пароль сотруднику безопасным способом."
              successText={(email, copied) => `Пользователь ${email} создан. ${copiedNote(copied)}`}
              onSubmit={(email, password) => usersApi.create({ email, password }).then(() => undefined)}
              describeError={(e) => describeUserError(e, 'create')}
            />

            <div className={styles.column}>
              <PromoteAdminCard
                onSubmit={(email) => usersApi.promote(email).then(() => undefined)}
                describeError={(e) => describeUserError(e, 'promote')}
              />
              <PasswordIssueCard
                className={styles.reset}
                title="Обновить пароль"
                description="Выдайте новый пароль действующему сотруднику ежемесячно или по его запросу."
                generateLabel="Сгенерировать новый пароль"
                submitLabel="Обновить и скопировать пароль"
                hintIdle="Учётная запись сохраняется. Старый пароль станет недействительным после обновления."
                hintGenerated="После обновления старый пароль перестанет действовать."
                successText={(email, copied) => `Пароль для ${email} обновлён. ${copiedNote(copied)}`}
                onSubmit={(email, password) => usersApi.resetPassword({ email, password }).then(() => undefined)}
                describeError={(e) => describeUserError(e, 'reset')}
              />
            </div>
          </div>
        </div>
      </ScrollArea>
    </>
  )
}
