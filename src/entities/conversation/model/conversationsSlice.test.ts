import { describe, expect, it } from 'vitest'
import conversationsReducer, { setQuery } from './conversationsSlice'
import uiReducer, { closeSidebar, toggleSidebar } from '@/shared/lib/redux/uiSlice'
import { sessionEnded } from '@/shared/lib/redux/session'

describe('conversationsSlice', () => {
  it('setQuery обновляет поисковый запрос', () => {
    expect(conversationsReducer(undefined, setQuery('отток'))).toEqual({ query: 'отток' })
  })

  it('sessionEnded сбрасывает запрос', () => {
    const s = conversationsReducer({ query: 'отток' }, sessionEnded())
    expect(s.query).toBe('')
  })
})

describe('uiSlice', () => {
  it('toggleSidebar переключает видимость сайдбара', () => {
    expect(uiReducer({ sidebarOpen: false }, toggleSidebar())).toEqual({ sidebarOpen: true })
    expect(uiReducer({ sidebarOpen: true }, toggleSidebar())).toEqual({ sidebarOpen: false })
  })

  it('closeSidebar закрывает сайдбар', () => {
    expect(uiReducer({ sidebarOpen: true }, closeSidebar())).toEqual({ sidebarOpen: false })
  })
})
