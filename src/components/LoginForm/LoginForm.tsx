import { useState } from 'react'
import type { FormEvent } from 'react'
import { isEmail } from '../../utils/validators'
import Button from '../Button/Button'
import FormAlert from '../FormAlert/FormAlert'
import TextField from '../TextField/TextField'
import styles from './LoginForm.module.css'

interface LoginFormProps {
  loading: boolean
  error: string | null
  onSubmit: (email: string, password: string) => void
}

export default function LoginForm({ loading, error, onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (loading) return
    if (!isEmail(email.trim()) || !password) {
      setLocalError('Введите почту и пароль.')
      return
    }
    setLocalError(null)
    onSubmit(email.trim(), password)
  }

  const message = localError ?? error

  return (
    <form onSubmit={submit} noValidate>
      <h1 className={styles.title}>Вход в сервис</h1>
      <p className={styles.description}>Введите почту и пароль, выданный администратором.</p>

      <div className={styles.fields}>
        <TextField
          label="Электронная почта"
          type="email"
          name="email"
          autoComplete="username"
          placeholder="name@company.ru"
          autoFocus
          value={email}
          invalid={Boolean(localError)}
          onChange={(e) => {
            setEmail(e.target.value)
            setLocalError(null)
          }}
        />
        <TextField
          label="Пароль"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Введите пароль"
          value={password}
          invalid={Boolean(localError)}
          onChange={(e) => {
            setPassword(e.target.value)
            setLocalError(null)
          }}
        />
        {message && <FormAlert>{message}</FormAlert>}
        <Button variant="primary" block type="submit" disabled={loading}>
          {loading ? 'Входим…' : 'Войти'}
        </Button>
      </div>

      <p className={styles.note}>Нет доступа? Обратитесь к администратору.</p>
    </form>
  )
}
