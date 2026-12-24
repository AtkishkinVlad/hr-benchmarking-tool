import { usersApi } from '@/entities/user'
import { usePasswordIssueForm } from './model/usePasswordIssueForm'
import { copiedNote } from './model/copiedNote'
import { describeUserError } from './errors'
import PasswordIssueCard from './PasswordIssueCard'

/**
Карточка обновления пароля — конкретная конфигурация PasswordIssueCard.
*/
export default function ResetPasswordCard({ className }: { className?: string }) {
  const form = usePasswordIssueForm((error) => describeUserError(error, 'reset'))
  return (
    <PasswordIssueCard
      className={className}
      form={form}
      title="Обновить пароль"
      description="Выдайте новый пароль действующему сотруднику ежемесячно или по его запросу."
      generateLabel="Сгенерировать новый пароль"
      submitLabel="Обновить и скопировать пароль"
      hintIdle="Учётная запись сохраняется. Старый пароль станет недействительным после обновления."
      hintGenerated="После обновления старый пароль перестанет действовать."
      successText={(email, copied) => `Пароль для ${email} обновлён. ${copiedNote(copied)}`}
      onSubmit={(email, password) => usersApi.resetPassword({ email, password }).then(() => undefined)}
    />
  )
}
