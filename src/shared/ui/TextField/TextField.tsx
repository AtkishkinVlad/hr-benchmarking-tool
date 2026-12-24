import { useId } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'
import { cx } from '@/shared/lib'
import styles from './TextField.module.css'

interface TextFieldProperties extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  hideLabel?: boolean
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

export default function TextField({ label, hideLabel = false, invalid = false, className, ref, ...rest }: TextFieldProperties) {
  const id = useId()
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={cx(styles.label, hideLabel && styles.srOnly)}>
        {label}
      </label>
      <input ref={ref} id={id} className={cx(styles.input, invalid && styles.invalid)} aria-invalid={invalid || undefined} {...rest} />
    </div>
  )
}
