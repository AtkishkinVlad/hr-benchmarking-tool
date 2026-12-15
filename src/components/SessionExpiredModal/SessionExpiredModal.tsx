import { logout } from '../../store/authSlice'
import { useAppDispatch } from '../../store/hooks'
import Button from '../Button/Button'
import styles from './SessionExpiredModal.module.css'

export default function SessionExpiredModal() {
  const dispatch = useAppDispatch()
  return (
    <div className={styles.backdrop}>
      <div
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-expired-title"
        aria-describedby="session-expired-text"
        onKeyDown={(e) => e.key === 'Tab' && e.preventDefault()}
      >
        <h2 id="session-expired-title" className={styles.title}>
          Сессия истекла
        </h2>
        <p id="session-expired-text" className={styles.text}>
          Войдите снова, чтобы продолжить работу. Ваши диалоги сохранены.
        </p>
        <Button variant="primary" block autoFocus onClick={() => void dispatch(logout({ remote: false }))}>
          Войти
        </Button>
      </div>
    </div>
  )
}
