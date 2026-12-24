import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './Button.module.css'
import { cx } from '@/shared/lib'

interface ButtonProperties extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost'
  block?: boolean
  to?: string
  children: ReactNode
}

export default function Button({
  variant = 'outline',
  block = false,
  to,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProperties) {
  const cls = cx(styles.button, styles[variant], block && styles.block, className)
  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  )
}
