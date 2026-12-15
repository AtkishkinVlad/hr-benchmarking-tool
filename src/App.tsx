import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import SessionExpiredModal from './components/SessionExpiredModal/SessionExpiredModal'
import styles from './App.module.css'
import Sidebar from './components/Sidebar/Sidebar'
import StateMessage, { Spinner } from './components/StateMessage/StateMessage'
import { BarChartIcon, DatabaseIcon } from './components/icons'
import LoginPage from './pages/LoginPage/LoginPage'
import ChatPage from './pages/ChatPage/ChatPage'
import StubPage from './pages/StubPage/StubPage'
import UsersPage from './pages/UsersPage/UsersPage'
import { restoreSession, selectIsAdmin, sessionExpired } from './store/authSlice'
import { fetchConversations } from './store/conversationsSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'
import { closeSidebar } from './store/uiSlice'

function ProtectedLayout() {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const status = useAppSelector((s) => s.auth.status)
  const expired = useAppSelector((s) => s.auth.sessionExpired)
  const sidebarOpen = useAppSelector((s) => s.ui.sidebarOpen)

  useEffect(() => {
    if (status === 'authenticated') void dispatch(fetchConversations())
  }, [status, dispatch])

   useEffect(() => {
     dispatch(closeSidebar())
   }, [pathname, dispatch])

  if (status !== 'authenticated') return <Navigate to="/login" replace />
 
   return (
     <div className={styles.layout}>
       <Sidebar />
       {sidebarOpen && <div className={styles.scrim} onClick={() => dispatch(closeSidebar())} />}
       <main className={styles.main}>
        <Outlet />
       </main>
      {expired && <SessionExpiredModal />}
     </div>
   )
 }

function RequireAdmin({ children }: { children: ReactNode }) {
  return useAppSelector(selectIsAdmin) ? children : <Navigate to="/" replace />
}

export default function App() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((s) => s.auth.status)

  useEffect(() => {
    void dispatch(restoreSession())
  }, [dispatch])

  useEffect(() => {
    const onUnauthorized = () => dispatch(sessionExpired())
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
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
        <Route path="/data" element={<StubPage title="Данные" icon={<DatabaseIcon size={32} />} />} />
        <Route path="/dashboards" element={<StubPage title="Дашборды" icon={<BarChartIcon size={32} />} />} />
        <Route
          path="/users"
          element={
            <RequireAdmin>
              <UsersPage />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
