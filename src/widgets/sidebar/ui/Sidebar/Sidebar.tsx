import { NavLink } from 'react-router-dom'
import { selectIsAdmin, selectIsPremium } from '@/entities/user'
import { useStartNewDialog } from '@/features/ask-question'
import { useAppSelector } from '@/shared/lib/redux'
import { cx } from '@/shared/lib'
import AccountMenu from '../AccountMenu/AccountMenu'
import { BarChartIcon, DatabaseIcon, MenuIcon, PlusIcon } from '@/shared/ui'
import styles from './Sidebar.module.css'
import SearchInput from '../SearchInput/SearchInput'
import HistoryList from '../HistoryList/HistoryList'

export default function Sidebar() {
  const isOpen = useAppSelector((s) => s.ui.sidebarOpen)
  const isAdmin = useAppSelector(selectIsAdmin)
  const isPremium = useAppSelector(selectIsPremium)
  const startNewDialog = useStartNewDialog()

  const navClass = ({ isActive }: { isActive: boolean }) => cx(styles.navLink, isActive && styles.active)

  return (
    <aside className={cx(styles.sidebar, isOpen && styles.open)}>
      <div className={styles.brand}>Бенчмаркинг HR‑показателей</div>

      <button type="button" data-testid="new-dialog" className={styles.newButton} onClick={startNewDialog}>
        <PlusIcon size={18} />
        Новый диалог
      </button>

      <SearchInput />

      <HistoryList />
      <div className={styles.navLinks}>
        {isAdmin && (
          <NavLink to="/data" className={navClass}>
            <DatabaseIcon />
            Данные
          </NavLink>
        )}
        <NavLink to="/dashboards" className={navClass}>
          <BarChartIcon />
          Дашборды
        </NavLink>
        {isPremium && (
          <NavLink to="/users" className={navClass}>
            <MenuIcon />
            Пользователи
          </NavLink>
        )}
        <AccountMenu />
      </div>
    </aside>
  )
}
