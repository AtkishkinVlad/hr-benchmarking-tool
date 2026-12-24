import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { UseFormRegisterReturn } from 'react-hook-form'
import type { ActionError } from '@/entities/user'
import { copyText, isEmail } from '@/shared/lib'
import { Passwords } from '@/shared/lib'

/**
State-машина карточек выдачи пароля: form → generated → done.
Почта — поле react-hook-form (клиентская валидация), фазы и серверные ошибки — здесь.
Карточки презентационны: весь state приходит из хука.
*/

export type PasswordIssuePhase = 'form' | 'generated' | 'done'

export interface PasswordIssueResult {
  email: string
  copied: boolean
}

interface EmailValues {
  email: string
}

export interface PasswordIssueForm {
  emailInvalid: boolean
  password: string | null
  busy: boolean
  error: ActionError | null
  result: PasswordIssueResult | null
  phase: PasswordIssuePhase
  emailProps: UseFormRegisterReturn<'email'>
  generate: () => Promise<void>
  submit: (onSubmit: (email: string, password: string) => Promise<void>) => Promise<void>
  copyAgain: () => Promise<void>
  reset: () => void
}

export function usePasswordIssueForm(describeError: (error: unknown) => ActionError): PasswordIssueForm {
  const {
    register,
    handleSubmit,
    getValues,
    reset: resetForm,
    formState: { errors },
  } = useForm<EmailValues>({ defaultValues: { email: '' }, mode: 'onChange' })

  const [password, setPassword] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ActionError | null>(null)
  const [result, setResult] = useState<PasswordIssueResult | null>(null)

  const phase: PasswordIssuePhase = result ? 'done' : (password ? 'generated' : 'form')

  const generate = handleSubmit(() => {
    setError(null)
    setPassword(Passwords.generate())
  })

  const submit: PasswordIssueForm['submit'] = async (onSubmit) => {
    if (!password || busy) {
      return
    }
    setBusy(true)
    setError(null)
    const copied = await copyText(password)
    try {
      const target = getValues('email').trim()
      await onSubmit(target, password)
      setResult({ email: target, copied })
    } catch (submitError) {
      const described = describeError(submitError)
      setError(described)
      if (described.field) {
        setPassword(null)
      }
    } finally {
      setBusy(false)
    }
  }

  const copyAgain = async () => {
    if (!password) {
      return
    }
    const copied = await copyText(password)
    setResult((r) => r && { ...r, copied })
  }

  const reset = () => {
    resetForm({ email: '' })
    setPassword(null)
    setResult(null)
    setError(null)
  }

  return {
    emailInvalid: Boolean(errors.email),
    password,
    busy,
    error,
    result,
    phase,
    emailProps: register('email', { validate: (value) => isEmail(value.trim()) }),
    generate,
    submit,
    copyAgain,
    reset,
  }
}
