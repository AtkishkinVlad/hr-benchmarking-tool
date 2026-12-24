import { Navigate } from 'react-router-dom'
import { LoginForm } from '@/features/login'
import { useLoginMutation } from '@/entities/user'
import { useAppSelector } from '@/shared/lib/redux'
import { isMock } from '@/shared/config/env'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const status = useAppSelector((s) => s.auth.status)
  const isLoading = useAppSelector((s) => s.auth.loginLoading)
  const error = useAppSelector((s) => s.auth.loginError)
  const [login] = useLoginMutation()

  if (status === 'authenticated') {return <Navigate to="/" replace />}

  return (
    <div className={styles.page}>
      <div className={styles.brand}>Бенчмаркинг HR‑показателей</div>
      <div className={styles.card}>
        <LoginForm
          loading={isLoading}
          error={error}
          onSubmit={(email, password) => void login({ email, password })}
        />
      </div>
      {isMock && <p className={styles.mock}>Демо-режим: admin@example.com / mock-admin-password</p>}
    </div>
  )
}
