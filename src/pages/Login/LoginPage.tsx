import { Navigate } from 'react-router-dom'
import { LoginForm } from '@/features/login'
import { useLoginMutation, selectLoginState } from '@/entities/user'
import { useAppSelector } from '@/shared/lib/redux'
import { isMock } from '@/shared/config/env'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const { status, loginLoading, loginError } = useAppSelector(selectLoginState)
  const [login] = useLoginMutation()

  if (status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  return (
    <div className={styles.page}>
      <div className={styles.brand}>Бенчмаркинг HR‑показателей</div>
      <div className={styles.card}>
        <LoginForm
          loading={loginLoading}
          error={loginError}
          onSubmit={(email, password) => void login({ email, password })}
        />
      </div>
      {isMock && <p className={styles.mock}>Демо-режим: admin@example.com / mock-admin-password</p>}
    </div>
  )
}
