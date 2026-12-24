import { usersApi } from '@/entities/user'
import { usePasswordIssueForm } from './model/usePasswordIssueForm'
import { copiedNote } from './model/copiedNote'
import { describeUserError } from './errors'
import PasswordIssueCard from './PasswordIssueCard'

/**
Карточка создания пользователя — конкретная конфигурация PasswordIssueCard.
*/
export default function CreateUserCard({ className }: { className?: string }) {
  const form = usePasswordIssueForm((error) => describeUserError(error, 'create'))
  return (
    <PasswordIssueCard
      className={className}
      form={form}
      title="Новый пользователь"
      description="Укажите почту сотрудника и сгенерируйте пароль для входа."
      generateLabel="Сгенерировать пароль"
      submitLabel="Создать и скопировать пароль"
      hintIdle="Пароль можно перегенерировать до создания учётной записи."
      hintGenerated="После создания передайте пароль сотруднику безопасным способом."
      successText={(email, copied) => `Пользователь ${email} создан. ${copiedNote(copied)}`}
      onSubmit={(email, password) => usersApi.create({ email, password }).then(() => undefined)}
    />
  )
}
