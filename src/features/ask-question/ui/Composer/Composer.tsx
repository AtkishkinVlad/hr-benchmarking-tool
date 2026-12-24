import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import styles from './Composer.module.css'
import type { AskFn as AskFunction } from '../../model/useAsk'
import { useAppDispatch, useAppSelector } from '@/shared/lib/redux'
import { setDraft } from '@/entities/conversation'
import { cx } from '@/shared/lib'
import { ArrowUpIcon } from '@/shared/ui'

const MAX_HEIGHT = 200

interface ComposerProperties {
  onSubmit: AskFunction
  busy: boolean
  error: string | null
  focusKey: string
}

export default function Composer({ onSubmit, busy, error, focusKey }: ComposerProperties) {
  const dispatch = useAppDispatch()
  const draft = useAppSelector((s) => s.chat.draft)
  const focusRequestId = useAppSelector((s) => s.chat.focusRequestId)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const element = textareaRef.current
    if (!element) {
      return
    }
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`
  }, [draft])

  useEffect(() => {
    textareaRef.current?.focus()
  }, [focusKey])

  // prefill из подсказок приветственного экрана: фокус и курсор в конец текста
  useEffect(() => {
    const element = textareaRef.current
    if (!element || focusRequestId === 0) {
      return
    }
    element.focus()
    element.setSelectionRange(element.value.length, element.value.length)
  }, [focusRequestId])

  const canSend = draft.trim().length > 0 && !busy

  const submit = async () => {
    if (!canSend) {
      return
    }
    if (await onSubmit(draft)) {
      dispatch(setDraft(''))
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) {
      return
    }

    e.preventDefault()
    void submit()
  }

  return (
    <div className={styles.composer}>
      <div className={styles.box}>
        <textarea
          id="composer-input"
          ref={textareaRef}
          rows={1}
          value={draft}
          placeholder="Задайте вопрос о показателях предприятий…"
          aria-label="Вопрос о показателях предприятий"
          onChange={(e) => dispatch(setDraft(e.target.value))}
          onKeyDown={onKeyDown}
        />
        <div className={styles.row}>
          <span className={styles.hint}>Период и предприятия укажите в вопросе</span>
          <button
            type="button"
            data-testid="composer-send"
            className={cx(styles.send, canSend && styles.sendActive)}
            disabled={!canSend}
            aria-label="Отправить"
            onClick={() => void submit()}
          >
            <ArrowUpIcon size={18} />
          </button>
        </div>
      </div>
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
      <div className={styles.keys}>Enter — отправить · Shift + Enter — перенос строки</div>
    </div>
  )
}
