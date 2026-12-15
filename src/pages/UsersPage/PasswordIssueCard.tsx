import { useState } from 'react'
import type { ChangeEvent } from 'react'
import Button from '../../components/Button/Button'
import Card from '../../components/Card/Card'
import FormAlert from '../../components/FormAlert/FormAlert'
import TextField from '../../components/TextField/TextField'
import { CopyIcon, RefreshIcon } from '../../components/icons'
import type { ActionError } from '../../types/auth'
import { copyText } from '../../utils/clipboard'
import { generatePassword } from '../../utils/generatePassword'
import { isEmail } from '../../utils/validators'
import styles from './PasswordIssueCard.module.css'

interface PasswordIssueCardProps {
  title: string
  description: string
  generateLabel: string
  submitLabel: string
  generatedLabel?: string
  hintIdle: string
  hintGenerated: string
  successText: (email: string, copied: boolean) => string
  onSubmit: (email: string, password: string) => Promise<void>
  describeError: (error: unknown) => ActionError
  className?: string
}

export default function PasswordIssueCard({
  title,
  description,
  generateLabel,
  submitLabel,
  generatedLabel,
  hintIdle,
  hintGenerated,
  successText,
  onSubmit,
  describeError,
  className,
}: PasswordIssueCardProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ActionError | null>(null)
  const [result, setResult] = useState<{ email: string; copied: boolean } | null>(null)

  const phase = result ? 'done' : password ? 'generated' : 'form'

  const changeEmail = (e: ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
    setError(null)
  }

  const generate = () => {
    if (!isEmail(email.trim())) {
      setError({ text: 'Введите корректную почту сотрудника.', field: true })
      return
    }
    setError(null)
    setPassword(generatePassword())
  }

  const submit = async () => {
    if (!password || busy) return
    setBusy(true)
    setError(null)
    const copied = await copyText(password)
    try {
      await onSubmit(email.trim(), password)
      setResult({ email: email.trim(), copied })
    } catch (e) {
      const described = describeError(e)
      setError(described)
      if (described.field) setPassword(null)
    } finally {
      setBusy(false)
    }
  }

  const copyAgain = async () => {
    if (!password) return
    const copied = await copyText(password)
    setResult((r) => r && { ...r, copied })
  }

  const reset = () => {
    setEmail('')
    setPassword(null)
    setResult(null)
    setError(null)
  }

  return (
    <Card title={title} description={description} className={className}>
      <TextField
        label="Электронная почта"
        type="email"
        name="email"
        autoComplete="off"
        placeholder="name@company.ru"
        value={email}
        invalid={Boolean(error?.field)}
        readOnly={busy || phase === 'done'}
        onChange={changeEmail}
      />

      {error && <FormAlert>{error.text}</FormAlert>}
      {result && <FormAlert kind="success">{successText(result.email, result.copied)}</FormAlert>}

      {phase === 'form' && (
        <>
          <Button variant="primary" block disabled={Boolean(error?.field)} onClick={generate}>
            {!error?.field && <RefreshIcon size={18} />}
            {generateLabel}
          </Button>
          {!error?.field && <p className={styles.hint}>{hintIdle}</p>}
        </>
      )}

      {password && (
        <TextField
          label={generatedLabel ?? 'Сгенерированный пароль'}
          hideLabel={!generatedLabel}
          autoComplete="off"
          spellCheck={false}
          value={password}
          readOnly
        />
      )}

      {phase === 'generated' && (
        <>
          <Button block disabled={busy} onClick={() => setPassword(generatePassword())}>
            <RefreshIcon size={18} />
            Перегенерировать пароль
          </Button>
          <Button variant="primary" block disabled={busy} onClick={() => void submit()}>
            <CopyIcon size={18} />
            {submitLabel}
          </Button>
          <p className={styles.hint}>{hintGenerated}</p>
        </>
      )}

      {phase === 'done' && (
        <>
          <Button block onClick={() => void copyAgain()}>
            <CopyIcon size={18} />
            Скопировать пароль
          </Button>
          <Button variant="primary" block onClick={reset}>
            Готово
          </Button>
        </>
      )}
    </Card>
  )
}
