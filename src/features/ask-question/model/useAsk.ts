import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateConversationMutation, useSendMessageMutation, selectComposerBusy } from '@/entities/conversation'
import { useAppSelector, useAppStore } from '@/shared/lib/redux'

export type AskFn = (text: string) => Promise<boolean>

export function useAsk(conversationId: string | undefined) {
  const navigate = useNavigate()
  const store = useAppStore()
  const isSending = useAppSelector((s) => selectComposerBusy(s, conversationId))
  const [createConversation, { isLoading: creating }] = useCreateConversationMutation()
  const [sendMessage] = useSendMessageMutation()
  const [error, setError] = useState<string | null>(null)
  // создание диалога — флаг мутации RTK Query: живёт рядом с мутацией, а не в сторе
  const isBusy = isSending || creating

  const ask: AskFn = useCallback(
    async (text) => {
      const question = text.trim()
      if (!question || isBusy) {
        return false
      }
      setError(null)
      try {
        let id = conversationId
        if (!id) {
          const created = await createConversation().unwrap()
          id = created.id
          void navigate(`/c/${id}`)
        }
        void sendMessage({
          conversationId: id,
          question,
          // живой флаг сессии для polling'а — API-слой не читает auth-слайс сам
          isSessionActive: () => store.getState().auth.status === 'authenticated',
        })
        return true
      } catch {
        setError('Не удалось создать диалог. Попробуйте ещё раз.')
        return false
      }
    },
    [isBusy, conversationId, createConversation, sendMessage, navigate, store],
  )

  return { ask, busy: isBusy, error }
}
