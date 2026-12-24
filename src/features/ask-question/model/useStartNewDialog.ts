import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { setDraft, setQuery } from '@/entities/conversation'
import { closeSidebar, useAppDispatch } from '@/shared/lib/redux'

/**
Сценарий «новый диалог»: очистка черновика и поиска, закрытие сайдбара, навигация.
*/
export function useStartNewDialog(): () => void {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  return useCallback(() => {
    dispatch(setDraft(''))
    dispatch(setQuery(''))
    dispatch(closeSidebar())
    void navigate('/')
  }, [dispatch, navigate])
}
