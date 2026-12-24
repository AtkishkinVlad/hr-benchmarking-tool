import { createSlice } from '@reduxjs/toolkit'
import { hasToken } from '@/shared/api/token'
import type { ApiError } from '@/shared/api/errors'
import type { AuthUser } from './types'
import { sessionEnded } from '@/shared/lib/redux/session'
import { authApi } from '../api/authApi'

export interface AuthState {
  status: 'checking' | 'authenticated' | 'unauthenticated'
  user: AuthUser | null
  sessionExpired: boolean
  loginLoading: boolean
  loginError: string | null
}

const signedOut = (): AuthState => ({
  status: 'unauthenticated',
  user: null,
  sessionExpired: false,
  loginLoading: false,
  loginError: null,
})

const initialState: AuthState = hasToken() ? { ...signedOut(), status: 'checking' } : signedOut()

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionExpired(state) {
      if (state.status === 'authenticated') {
        state.sessionExpired = true
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sessionEnded, () => signedOut())

      .addMatcher(authApi.endpoints.me.matchFulfilled, (state, { payload }) => {
        state.status = 'authenticated'
        state.user = payload
        state.sessionExpired = false
      })
      .addMatcher(authApi.endpoints.me.matchRejected, (state, { payload, error }) => {
        const apiError = (payload ?? error) as ApiError | undefined
        state.status = 'unauthenticated'
        // 401 — тихое истечение сессии, сообщение об ошибке не показываем
        state.loginError = apiError?.status === 401 ? null : 'Не удалось проверить сессию. Войдите снова.'
      })

      .addMatcher(authApi.endpoints.login.matchPending, (state) => {
        state.loginLoading = true
        state.loginError = null
      })
      .addMatcher(authApi.endpoints.login.matchFulfilled, (state, { payload }) => {
        state.status = 'authenticated'
        state.user = payload
        state.sessionExpired = false
        state.loginLoading = false
      })
      .addMatcher(authApi.endpoints.login.matchRejected, (state, { payload, error }) => {
        state.loginLoading = false
        state.loginError = ((payload ?? error) as ApiError | undefined)?.message ?? 'Не удалось войти.'
      })
  },
})

export const { sessionExpired } = slice.actions
export const selectIsAdmin = (state: { auth: AuthState }): boolean => state.auth.user?.isAdmin ?? false
export const selectIsPremium = (state: { auth: AuthState }): boolean => state.auth.user?.isPremium ?? false
export const selectLoginState = (state: { auth: AuthState }): Pick<AuthState, 'status' | 'loginLoading' | 'loginError'> => ({
  status: state.auth.status,
  loginLoading: state.auth.loginLoading,
  loginError: state.auth.loginError,
})
export default slice.reducer
