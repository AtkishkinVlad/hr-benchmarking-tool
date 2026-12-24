import { NavLink, useNavigate } from 'react-router-dom'
import { setDraft } from '@/entities/conversation'
import { selectIsAdmin, selectIsPremium } from '@/entities/user'
import { setQuery } from '@/entities/conversation'
import { useAppDispatch, useAppSelector } from '@/shared/lib/redux'
import { closeSidebar } from '@/shared/lib/redux'
import { cx } from '@/shared/lib'
import AccountMenu from '../AccountMenu/AccountMenu'
import { BarChartIcon, DatabaseIcon, MenuIcon, PlusIcon } from '@/shared/ui'
import styles from './Sidebar.module.css'
import SearchInput from '../SearchInput/SearchInput'
import HistoryList from '../HistoryList/HistoryList'

export default function Sidebar() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const isOpen = useAppSelector((s) => s.ui.sidebarOpen)
  const isAdmin = useAppSelector(selectIsAdmin)
  const isPremium = useAppSelector(selectIsPremium)

  const newDialog = () => {
    dispatch(setDraft(''))
    dispatch(setQuery(''))
    dispatch(closeSidebar())
    void navigate('/')
  }

  const navClass = ({ isActive }: { isActive: boolean }) => cx(styles.navLink, isActive && styles.active)

  return (
    <aside className={cx(styles.sidebar, isOpen && styles.open)}>
      <div className={styles.brand}>Бенчмаркинг HR‑показателей</div>

      <button type="button" data-testid="new-dialog" className={styles.newButton} onClick={newDialog}>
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
