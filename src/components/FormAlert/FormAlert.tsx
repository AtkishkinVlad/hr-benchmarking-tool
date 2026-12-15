import type { ReactNode } from 'react'
import { cx } from '../../utils/cx'
import { CheckIcon, WarningIcon } from '../icons'
import styles from './FormAlert.module.css'

interface FormAlertProps {
  kind?: 'error' | 'success'
  children: ReactNode
}

export default function FormAlert({ kind = 'error', children }: FormAlertProps) {
  const error = kind === 'error'
  return (
    <div className={cx(styles.alert, error ? styles.error : styles.success)} role={error ? 'alert' : 'status'}>
      {error ? <WarningIcon size={18} /> : <CheckIcon size={18} />}
      <span>{children}</span>
    </div>
  )
}
