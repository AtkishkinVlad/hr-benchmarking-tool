import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateConversationMutation, useSendMessageMutation, selectSending } from '@/entities/conversation'
import { useAppSelector } from '@/shared/lib/redux'

export type AskFn = (text: string) => Promise<boolean>

export function useAsk(conversationId: string | undefined) {
  const navigate = useNavigate()
  const isSending = useAppSelector((s) => selectSending(s, conversationId))
  const [createConversation, { isLoading: creating }] = useCreateConversationMutation()
  const [sendMessage] = useSendMessageMutation()
  const [error, setError] = useState<string | null>(null)
  const isBusy = isSending || creating

  const ask: AskFn = useCallback(
    async (text) => {
      const question = text.trim()
      if (!question || isBusy) {return false}
      setError(null)
      try {
        let id = conversationId
        if (!id) {
          const created = await createConversation().unwrap()
          id = created.id
          void navigate(`/c/${id}`)
        }
        void sendMessage({ conversationId: id, question })
        return true
      } catch {
        setError('Не удалось создать диалог. Попробуйте ещё раз.')
        return false
      }
    },
    [isBusy, conversationId, createConversation, sendMessage, navigate],
  )

  return { ask, busy: isBusy, error }
}
