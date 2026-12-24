import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Card, FormAlert, TextField } from '@/shared/ui'
import type { ActionError } from '@/entities/user'
import { isEmail } from '@/shared/lib'
import styles from './PromoteAdminCard.module.css'

interface PromoteAdminCardProperties {
  onSubmit: (email: string) => Promise<void>
  describeError: (error: unknown) => ActionError
  className?: string
}

export default function PromoteAdminCard({ onSubmit, describeError, className }: PromoteAdminCardProperties) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ActionError | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) {return}
    const target = email.trim()
    if (!isEmail(target)) {
      setError({ text: 'Введите корректную почту сотрудника.', field: true })
      return
    }
    setBusy(true)
    setError(null)
    setSuccess(null)
    try {
      await onSubmit(target)
      setSuccess(`Пользователь ${target} назначен администратором.`)
      setEmail('')
    } catch (error_) {
      setError(describeError(error_))
    } finally {
      setBusy(false)
    }
  }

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
          name="email"
          autoComplete="off"
          placeholder="name@company.ru"
          value={email}
          invalid={Boolean(error?.field)}
          readOnly={busy}
          onChange={(e) => {
            setEmail(e.target.value)
            setError(null)
            setSuccess(null)
          }}
        />
        {error && <FormAlert>{error.text}</FormAlert>}
        {success && <FormAlert kind="success">{success}</FormAlert>}
        <Button variant="primary" block type="submit" disabled={busy || Boolean(error?.field)}>
          Сделать админом
        </Button>
      </form>
    </Card>
  )
}
