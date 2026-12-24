import type { Mock } from 'vitest'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import { api } from '@/shared/api/client'
import { baseApi } from '@/shared/api/baseApi'
import { clearToken, getToken, setToken } from '@/shared/api/token'
import authReducer, { sessionExpired } from './authSlice'
import type { AuthState } from './authSlice'
import { authApi } from '../api/authApi'

vi.mock('@/shared/api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/api/client')>()
  return {
    ...actual,
    api: { request: vi.fn(), get: vi.fn(), post: vi.fn(), patch: vi.fn() },
  }
})

const mockApi = api as unknown as { request: Mock; get: Mock; post: Mock; patch: Mock }

const storage = new Map<string, string>()

beforeAll(() => {
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (storage.has(k) ? storage.get(k)! : null),
    setItem: (k: string, v: unknown) => void storage.set(k, String(v)),
    removeItem: (k: string) => void storage.delete(k),
    clear: () => storage.clear(),
  })
})

const axiosError = (status: number, detail: string) => {
  const e = new Error(detail)
  Object.assign(e, { isAxiosError: true, response: { status, data: { detail } } })
  return e
}

const AUTHENTICATED: AuthState = {
  status: 'authenticated',
  user: { id: '1', email: 'a@b.c', isAdmin: true, isPremium: false, roleLabel: 'Администратор' },
  sessionExpired: false,
  loginLoading: false,
  loginError: null,
}

function makeStore(auth?: AuthState) {
  return configureStore({
    reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (gDM) => gDM().concat(baseApi.middleware),
    preloadedState: auth ? ({ auth } as never) : undefined,
  })
}

describe('authSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    storage.clear()
    vi.stubEnv('VITE_TOKEN_KEY', 'test-key')
  })

  it('login успех: токен сохранён, статус authenticated, пользователь в сторе', async () => {
    mockApi.post.mockResolvedValue({ data: { access_token: 'tok-1' } })
    mockApi.get.mockResolvedValue({ data: { id: 1, email: 'a@b.c', role: 'admin' } })
    const store = makeStore()

    await store.dispatch(authApi.endpoints.login.initiate({ email: ' a@b.c ', password: 'pw' }))

    expect(mockApi.post).toHaveBeenCalledWith('/auth/login', { email: 'a@b.c', password: 'pw' }, { skipAuthEvent: true })
    expect(await getToken()).toBe('tok-1')
    expect(store.getState().auth).toMatchObject({ status: 'authenticated', loginLoading: false, loginError: null })
    expect(store.getState().auth.user?.email).toBe('a@b.c')
  })

  it('login 401: показывает текст про неверную почту/пароль, токен очищен', async () => {
    mockApi.post.mockRejectedValue(axiosError(401, 'Unauthorized'))
    const store = makeStore()

    await store.dispatch(authApi.endpoints.login.initiate({ email: 'a@b.c', password: 'pw' }))

    const { auth } = store.getState()
    expect(auth.status).toBe('unauthenticated')
    expect(auth.loginLoading).toBe(false)
    expect(auth.loginError).toBe('Неверная почта или пароль.')
    expect(await getToken()).toBeNull()
  })

  it('login 429: показывает текст про лимит попыток', async () => {
    mockApi.post.mockRejectedValue(axiosError(429, 'Too many requests'))
    const store = makeStore()

    await store.dispatch(authApi.endpoints.login.initiate({ email: 'a@b.c', password: 'pw' }))

    expect(store.getState().auth.loginError).toBe('Слишком много попыток входа. Попробуйте позже.')
  })

  it('me успех: восстанавливает сессию', async () => {
    mockApi.get.mockResolvedValue({ data: { id: 1, email: 'a@b.c', role: 'user' } })
    await setToken('tok-old')
    const store = makeStore({ ...AUTHENTICATED, status: 'checking', user: null })

    await store.dispatch(authApi.endpoints.me.initiate())

    expect(store.getState().auth.status).toBe('authenticated')
    expect(store.getState().auth.user?.email).toBe('a@b.c')
  })

  it('me 401: тихий выход без сообщения об ошибке, токен очищен', async () => {
    mockApi.get.mockRejectedValue(axiosError(401, 'Unauthorized'))
    await setToken('tok-old')
    const store = makeStore({ ...AUTHENTICATED, status: 'checking', user: null })

    await store.dispatch(authApi.endpoints.me.initiate())

    const { auth } = store.getState()
    expect(auth.status).toBe('unauthenticated')
    expect(auth.loginError).toBeNull()
    expect(await getToken()).toBeNull()
  })

  it('sessionExpired ставит флаг только при активной сессии', () => {
    const store = makeStore(AUTHENTICATED)
    store.dispatch(sessionExpired())
    expect(store.getState().auth.sessionExpired).toBe(true)

    const anon = makeStore()
    anon.dispatch(sessionExpired())
    expect(anon.getState().auth.sessionExpired).toBe(false)
  })

  it('logout: очищает токен, сбрасывает auth и кэш RTK Query', async () => {
    mockApi.post.mockResolvedValue({ data: {} })
    mockApi.get.mockResolvedValue({ data: { id: 1, email: 'a@b.c', role: 'user' } })
    await setToken('tok-1')
    const store = makeStore(AUTHENTICATED)

    await store.dispatch(authApi.endpoints.me.initiate())
    expect(Object.keys(store.getState().api.queries)).toHaveLength(1)

    await store.dispatch(authApi.endpoints.logout.initiate())

    expect(mockApi.post).toHaveBeenCalledWith('/auth/logout', undefined, { skipAuthEvent: true })
    expect(await getToken()).toBeNull()
    expect(store.getState().auth.status).toBe('unauthenticated')
    expect(store.getState().auth.user).toBeNull()
    expect(store.getState().api.queries).toEqual({})
  })

  it('logout с remote:false не вызывает сервер, но очищает локальную сессию', async () => {
    await setToken('tok-1')
    const store = makeStore(AUTHENTICATED)

    await store.dispatch(authApi.endpoints.logout.initiate({ remote: false }))

    expect(mockApi.post).not.toHaveBeenCalled()
    expect(await getToken()).toBeNull()
    expect(store.getState().auth.status).toBe('unauthenticated')
  })

  it('токен-бокс работает: setToken/getToken/clearToken, в хранилище — не открытый JWT', async () => {
    await setToken('tok-x')
    const raw = storage.get('hr_chat_token')
    expect(raw).toBeTruthy()
    expect(raw).not.toContain('tok-x')
    expect(await getToken()).toBe('tok-x')
    clearToken()
    expect(await getToken()).toBeNull()
  })

  it('без VITE_TOKEN_KEY: токен хранится открыто (dev-fallback)', async () => {
    vi.stubEnv('VITE_TOKEN_KEY', '')
    await setToken('tok-open')
    expect(storage.get('hr_chat_token')).toBe('tok-open')
    expect(await getToken()).toBe('tok-open')
  })
})
