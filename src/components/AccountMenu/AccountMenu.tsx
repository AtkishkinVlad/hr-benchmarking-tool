import { useEffect, useRef, useState } from 'react'
import { logout } from '../../store/authSlice'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import styles from './AccountMenu.module.css'

export default function AccountMenu() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((s) => s.auth.user)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) return null

  const caption = user.isAdmin ? user.roleLabel : 'Доступ к данным только у администраторов'

  return (
    <div ref={root} className={styles.root}>
      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.email} title={user.email}>
            {user.email}
          </div>
          <button type="button" role="menuitem" className={styles.item} onClick={() => void dispatch(logout())}>
            Выйти
          </button>
        </div>
      )}
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Аккаунт"
        onClick={() => setOpen((o) => !o)}
      >
        {caption}
      </button>
    </div>
  )
}
