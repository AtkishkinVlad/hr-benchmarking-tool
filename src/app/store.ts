import { configureStore } from '@reduxjs/toolkit'
import auth from '@/entities/user/model/authSlice'
import chat from '@/entities/conversation/model/chatSlice'
import conversations from '@/entities/conversation/model/conversationsSlice'
import ui from '@/shared/lib/redux/uiSlice'
import { baseApi } from '@/shared/api'

export const store = configureStore({
  reducer: {
    auth,
    conversations,
    chat,
    ui,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
})

export type AppStore = typeof store
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
