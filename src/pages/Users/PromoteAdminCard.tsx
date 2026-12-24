import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Card, FormAlert, TextField } from '@/shared/ui'
import type { ActionError } from '@/entities/user'
import { isEmail } from '@/shared/lib'
import { usersApi } from '@/entities/user'
import { describeUserError } from './errors'
import styles from './PromoteAdminCard.module.css'

interface PromoteAdminFormValues {
  email: string
}

/**
Карточка назначения администратора — самодостаточная (API и тексты внутри).
*/
export default function PromoteAdminCard({ className }: { className?: string }) {
  const [serverError, setServerError] = useState<ActionError | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm<PromoteAdminFormValues>({ defaultValues: { email: '' }, mode: 'onChange' })

  // смена почты сбрасывает результат предыдущей попытки
  const emailProps = register('email', {
    validate: (value) => isEmail(value.trim()),
    onChange: () => {
      setServerError(null)
      setSuccess(null)
    },
  })

  const submit = handleSubmit(async ({ email: raw }) => {
    const target = raw.trim()
    try {
      await usersApi.promote(target).then(() => undefined)
      setSuccess(`Пользователь ${target} назначен администратором.`)
      resetForm({ email: '' })
    } catch (error) {
      setServerError(describeUserError(error, 'promote'))
    }
  })

  return (
    <Card
      title="Назначить администратором"
      description="Введите почту сотрудника, чтобы дать ему доступ к управлению данными."
      className={className}
    >
      <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
        <TextField
          label="Электронная почта"
          type="email"
          autoComplete="off"
          placeholder="name@company.ru"
          invalid={Boolean(errors.email) || Boolean(serverError?.field)}
          {...emailProps}
        />
        {errors.email && !serverError && <FormAlert>Введите корректную почту сотрудника.</FormAlert>}
        {serverError && <FormAlert>{serverError.text}</FormAlert>}
        {success && <FormAlert kind="success">{success}</FormAlert>}
        <Button variant="primary" block type="submit" disabled={Boolean(errors.email)}>
          Сделать админом
        </Button>
      </form>
    </Card>
  )
}
