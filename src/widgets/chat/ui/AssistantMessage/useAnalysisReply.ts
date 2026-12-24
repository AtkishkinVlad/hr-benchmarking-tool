import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AssistantChatMessage, MessageAction, MessageActions } from '@/entities/conversation'
import { copyText } from '@/shared/lib'
import { toPlainText } from './toPlainText'

const isInternalPath = (to: string) => to.startsWith('/') && !to.startsWith('//')

/**
Действия полного ответа аналитика: навигация/повторный вопрос и копирование
плоского текста с самогаснущим флагом «Скопировано».
*/
export function useAnalysisReply(message: AssistantChatMessage, actions: MessageActions) {
  const { busy, onAsk, onToggleSave } = actions
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)

  // «Скопировано» гаснет само: таймер живёт, пока поднят флаг, и чистится размонтированием/повторным копированием
  useEffect(() => {
    if (!copied) {
      return
    }
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  const runAction = (action: MessageAction) => {
    if (action.type === 'navigate') {
      if (isInternalPath(action.to)) {
        void navigate(action.to)
      }
      return
    }
    if (!busy) {
      onAsk(action.question)
    }
  }

  const copy = async () => {
    if (!await copyText(toPlainText(message))) {
      return
    }
    setCopied(true)
  }

  return { busy, copied, runAction, copy, onToggleSave }
}
