import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Sidebar } from '@/widgets/sidebar'
import { SessionExpiredModal } from '@/features/session-expired'
import { BarChartIcon, StateMessage, Spinner } from '@/shared/ui'
import { selectIsPremium, sessionExpired, useMeQuery } from '@/entities/user'
import { useAppDispatch, useAppSelector } from '@/shared/lib/redux'
import { closeSidebar } from '@/shared/lib/redux'
import { LoginPage } from '@/pages/Login'
import { DataPage } from '@/pages/Data'
import { ChatPage } from '@/pages/Chat'
import { StubPage } from '@/pages/Stub'
import { UsersPage } from '@/pages/Users'
import styles from './App.module.css'

function ProtectedLayout() {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const status = useAppSelector((s) => s.auth.status)
  const isExpired = useAppSelector((s) => s.auth.sessionExpired)
  const isSidebarOpen = useAppSelector((s) => s.ui.sidebarOpen)

  useEffect(() => {
    dispatch(closeSidebar())
  }, [pathname, dispatch])

  if (status !== 'authenticated') {return <Navigate to="/login" replace />}
 
   return (
     <div className={styles.layout}>
       <Sidebar />
       {isSidebarOpen && <div className={styles.scrim} onClick={() => dispatch(closeSidebar())} />}
       <main className={styles.main}>
        <Outlet />
       </main>
      {isExpired && <SessionExpiredModal />}
     </div>
   )
 }

function RequirePremium({ children }: { children: ReactNode }) {
  return useAppSelector(selectIsPremium) ? children : <Navigate to="/" replace />
}

export default function App() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((s) => s.auth.status)

  // Восстановление сессии: запрос /auth/me выполняется только пока статус 'checking'
  useMeQuery(undefined, { skip: status !== 'checking' })

  useEffect(() => {
    const onUnauthorized = () => dispatch(sessionExpired())
    globalThis.addEventListener('auth:unauthorized', onUnauthorized)
    return () => globalThis.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [dispatch])

  if (status === 'checking') {
    return (
      <div className={styles.splash}>
        <StateMessage>
          <Spinner />
          Проверяю доступ…
        </StateMessage>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<ChatPage />} />
        <Route path="/c/:conversationId" element={<ChatPage />} />
        <Route path="/data" element={<DataPage />}/>
        <Route path="/dashboards" element={<StubPage title="Дашборды" icon={<BarChartIcon size={32} />} />} />
        <Route
          path="/users"
          element={
            <RequirePremium>
              <UsersPage />
            </RequirePremium>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
