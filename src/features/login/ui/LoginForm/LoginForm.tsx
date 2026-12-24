import { useForm } from 'react-hook-form'
import { isEmail } from '@/shared/lib'
import { Button, FormAlert, TextField } from '@/shared/ui'
import styles from './LoginForm.module.css'

interface LoginFormValues {
  email: string
  password: string
}

interface LoginFormProperties {
  loading: boolean
  error: string | null
  onSubmit: (email: string, password: string) => void
}

export default function LoginForm({ loading, error, onSubmit }: LoginFormProperties) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ defaultValues: { email: '', password: '' } })

  const submit = handleSubmit(({ email, password }) => {
    if (loading) {
      return
    }
    onSubmit(email.trim(), password)
  })

  const localError = errors.email || errors.password ? 'Введите почту и пароль.' : null
  const message = localError ?? error

  return (
    <form onSubmit={(e) => void submit(e)} noValidate data-testid="login-form">
      <h1 className={styles.title}>Вход в сервис</h1>
      <p className={styles.description}>Введите почту и пароль, выданный администратором.</p>

      <div className={styles.fields}>
        <TextField
          label="Электронная почта"
          type="email"
          autoComplete="username"
          placeholder="name@company.ru"
          autoFocus
          invalid={Boolean(errors.email)}
          {...register('email', { validate: (value) => isEmail(value.trim()) })}
        />
        <TextField
          label="Пароль"
          type="password"
          autoComplete="current-password"
          placeholder="Введите пароль"
          invalid={Boolean(errors.password)}
          {...register('password', { validate: Boolean })}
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
