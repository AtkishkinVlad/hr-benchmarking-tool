import { Navigate } from 'react-router-dom'
import LoginForm from '../../components/LoginForm/LoginForm'
import { login } from '../../store/authSlice'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import styles from './LoginPage.module.css'

const isMock = import.meta.env.VITE_USE_MOCKS === 'true'

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((s) => s.auth.status)
  const loading = useAppSelector((s) => s.auth.loginLoading)
  const error = useAppSelector((s) => s.auth.loginError)

  if (status === 'authenticated') return <Navigate to="/" replace />

  return (
    <div className={styles.page}>
      <div className={styles.brand}>Бенчмаркинг HR‑показателей</div>
      <div className={styles.card}>
        <LoginForm
          loading={loading}
          error={error}
          onSubmit={(email, password) => void dispatch(login({ email, password }))}
        />
      </div>
      {isMock && <p className={styles.mock}>Демо-режим: admin@example.com / mock-admin-password</p>}
    </div>
  )
}
