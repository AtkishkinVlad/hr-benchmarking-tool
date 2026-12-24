import type { ReactNode } from 'react'
import { cx } from '@/shared/lib'
import { CheckIcon, WarningIcon } from '../icons'
import styles from './FormAlert.module.css'

interface FormAlertProperties {
  kind?: 'error' | 'success'
  children: ReactNode
  className?: string
}

export default function FormAlert({ kind = 'error', className, children }: FormAlertProperties) {
  const isError = kind === 'error'
  return (
    <div className={cx(styles.alert, isError ? styles.error : styles.success, className)} role={isError ? 'alert' : 'status'}>
      {isError ? <WarningIcon size={18} /> : <CheckIcon size={18} />}
      <span>{children}</span>
    </div>
  )
}
