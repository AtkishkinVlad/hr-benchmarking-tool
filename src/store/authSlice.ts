import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { extractToken, normalizeUser } from '../api/adapters'
import { clearToken, getToken, setToken } from '../api/auth'
import { authApi } from '../api/auth'
import type { Credentials } from '../api/auth'
import { getErrorMessage, getErrorStatus } from '../api/client'
import type { AuthUser } from '../types/auth'
import { sessionEnded } from './session'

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

const initialState: AuthState = getToken() ? { ...signedOut(), status: 'checking' } : signedOut()

export const restoreSession = createAsyncThunk<AuthUser, void, { rejectValue: { expired: boolean } }>(
  'auth/restore',
  async (_, { rejectWithValue }) => {
    try {
      return normalizeUser(await authApi.me())
    } catch (e) {
      const expired = getErrorStatus(e) === 401
      if (expired) clearToken()
      return rejectWithValue({ expired })
    }
  },
  {
    condition: (_, { getState }) => (getState() as { auth: AuthState }).auth.status === 'checking',
  },
)

const LOGIN_ERRORS: Record<number, string> = {
  401: 'Неверная почта или пароль.',
  422: 'Введите корректную почту и пароль.',
  429: 'Слишком много попыток входа. Попробуйте позже.',
}

export const login = createAsyncThunk<AuthUser, Credentials, { rejectValue: string }>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const token = extractToken(await authApi.login(credentials))
      if (!token) throw new Error('Сервер не вернул токен сессии')
      setToken(token)
      return normalizeUser(await authApi.me())
    } catch (e) {
      clearToken()
      return rejectWithValue(LOGIN_ERRORS[getErrorStatus(e) ?? 0] ?? getErrorMessage(e))
    }
  },
)

export const logout = createAsyncThunk<void, { remote?: boolean } | undefined>(
  'auth/logout',
  async (arg, { dispatch }) => {
    if (arg?.remote !== false) {
      try {
        await authApi.logout()
      } catch {
      }
    }
    clearToken()
    dispatch(sessionEnded())
  },
)

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionExpired(state) {
      if (state.status === 'authenticated') state.sessionExpired = true
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.status = 'authenticated'
        state.user = payload
      })
      .addCase(restoreSession.rejected, (state, { payload }) => {
        state.status = 'unauthenticated'
        state.loginError = payload?.expired ? null : 'Не удалось проверить сессию. Войдите снова.'
      })

      .addCase(login.pending, (state) => {
        state.loginLoading = true
        state.loginError = null
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.status = 'authenticated'
        state.user = payload
        state.sessionExpired = false
        state.loginLoading = false
      })
      .addCase(login.rejected, (state, { payload }) => {
        state.loginLoading = false
        state.loginError = payload ?? 'Не удалось войти.'
      })

      .addCase(sessionEnded, () => signedOut())
  },
})

export const { sessionExpired } = slice.actions
export const selectIsAdmin = (state: { auth: AuthState }): boolean => state.auth.user?.isAdmin ?? false
export const selectIsPremium = (state: { auth: AuthState }): boolean => state.auth.user?.isPremium ?? false
export default slice.reducer
