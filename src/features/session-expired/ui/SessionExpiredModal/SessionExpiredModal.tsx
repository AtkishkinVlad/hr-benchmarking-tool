import { useLogoutMutation } from '@/entities/user'
import { Button, Modal } from '@/shared/ui'

export default function SessionExpiredModal() {
  const [logout] = useLogoutMutation()
  return (
    <Modal
      alert
      open
      testId="session-expired-modal"
      title="Сессия истекла"
      description="Войдите снова, чтобы продолжить работу. Ваши диалоги сохранены."
    >
      <Button variant="primary" block autoFocus onClick={() => void logout({ remote: false })}>
        Войти
      </Button>
    </Modal>
  )
}
