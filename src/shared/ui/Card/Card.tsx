import type { ReactNode } from 'react'
import { cx } from '@/shared/lib'
import styles from './Card.module.css'

interface CardProperties {
  title: string
  description: string
  className?: string
  children: ReactNode
}

export default function Card({ title, description, className, children }: CardProperties) {
  return (
    <section className={cx(styles.card, className)}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      <div className={styles.body}>{children}</div>
    </section>
  )
}
