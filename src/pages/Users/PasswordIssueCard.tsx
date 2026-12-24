import { Button, Card, CopyIcon, FormAlert, RefreshIcon, TextField } from '@/shared/ui'
import type { PasswordIssueForm } from './model/usePasswordIssueForm'
import styles from './PasswordIssueCard.module.css'

interface PasswordIssueCardProperties {
  form: PasswordIssueForm
  title: string
  description: string
  generateLabel: string
  submitLabel: string
  hintIdle: string
  hintGenerated: string
  successText: (email: string, copied: boolean) => string
  onSubmit: (email: string, password: string) => Promise<void>
  className?: string
}

/**
Презентационная карточка выдачи пароля — всё состояние приходит из usePasswordIssueForm.
*/
export default function PasswordIssueCard({
  form,
  title,
  description,
  generateLabel,
  submitLabel,
  hintIdle,
  hintGenerated,
  successText,
  onSubmit,
  className,
}: PasswordIssueCardProperties) {
  const { password, busy, error, result, phase, emailInvalid, emailProps, generate, submit, copyAgain, reset } = form

  return (
    <Card title={title} description={description} className={className}>
      <TextField
        label="Электронная почта"
        type="email"
        autoComplete="off"
        placeholder="name@company.ru"
        invalid={emailInvalid || Boolean(error?.field)}
        readOnly={busy || phase === 'done'}
        {...emailProps}
      />

      {emailInvalid && !error && <FormAlert>Введите корректную почту сотрудника.</FormAlert>}
      {error && <FormAlert>{error.text}</FormAlert>}
      {result && <FormAlert kind="success">{successText(result.email, result.copied)}</FormAlert>}

      {phase === 'form' && (
        <>
          <Button variant="primary" block disabled={emailInvalid && !error} onClick={() => void generate()}>
            {!emailInvalid && <RefreshIcon size={18} />}
            {generateLabel}
          </Button>
          {!emailInvalid && <p className={styles.hint}>{hintIdle}</p>}
        </>
      )}

      {password && (
        <TextField
          label="Сгенерированный пароль"
          autoComplete="off"
          spellCheck={false}
          value={password}
          readOnly
        />
      )}

      {phase === 'generated' && (
        <>
          <Button block disabled={busy} onClick={() => void generate()}>
            <RefreshIcon size={18} />
            Перегенерировать пароль
          </Button>
          <Button variant="primary" block disabled={busy} onClick={() => void submit(onSubmit)}>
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
