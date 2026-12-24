import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { sessionEnded } from '@/shared/lib/redux/session'

/**
Серверные данные списка разговоров живут в кэше RTK Query (`getConversations`).
Здесь остаётся только локальный поисковый запрос.
*/
export interface ConversationsState {
  query: string
}

const initialState: ConversationsState = { query: '' }

const slice = createSlice({
  name: 'conversations',
  initialState,
  reducers: {
    setQuery(state, { payload }: PayloadAction<string>) {
      state.query = payload
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionEnded, () => initialState)
  },
})

export const { setQuery } = slice.actions
export default slice.reducer
