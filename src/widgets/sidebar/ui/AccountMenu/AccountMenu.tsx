import { useLogoutMutation, getAccountCaption } from '@/entities/user'
import { useAppSelector } from '@/shared/lib/redux'
import { Menu, MenuItem } from '@/shared/ui'
import styles from './AccountMenu.module.css'

export default function AccountMenu() {
  const user = useAppSelector((s) => s.auth.user)
  const [logout] = useLogoutMutation()

  if (!user) {
    return null
  }

  const caption = getAccountCaption(user)

  return (
    <Menu
      side="top"
      contentClassName={styles.content}
      trigger={
        <button type="button" className={styles.trigger} title="Аккаунт">
          {caption}
        </button>
      }
    >
      <div className={styles.email} title={user.email}>
        {user.email}
      </div>
      <MenuItem onSelect={() => void logout()}>Выйти</MenuItem>
    </Menu>
  )
}
