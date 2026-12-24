import { ApiErrors } from '@/shared/api/errors'
import { Button, Spinner, StateMessage, StateTitle } from '@/shared/ui'

/**
Экран загрузки диалога.
*/
export function ConversationLoading() {
  return (
    <StateMessage>
      <Spinner />
      Загружаю диалог…
    </StateMessage>
  )
}

interface ConversationFailedProperties {
  error: unknown
  onRetry: () => void
}

/**
Экран ошибки загрузки диалога: 404 — отдельная заглушка, иначе повтор.
*/
export function ConversationFailed({ error, onRetry }: ConversationFailedProperties) {
  const isNotFound = ApiErrors.isNotFound(error)
  return (
    <StateMessage column>
      <StateTitle>{isNotFound ? 'Диалог не найден' : 'Не удалось загрузить диалог'}</StateTitle>
      {isNotFound ? (
        <Button to="/">Новый диалог</Button>
      ) : (
        <Button onClick={onRetry}>Повторить попытку</Button>
      )}
    </StateMessage>
  )
}
