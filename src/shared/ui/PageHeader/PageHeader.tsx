import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'
import { useAppDispatch } from '@/shared/lib/redux'
import { toggleSidebar } from '@/shared/lib/redux'
import { MenuIcon } from '../icons'
import { isMock } from '@/shared/config/env'

interface PageHeaderProperties {
  title: string
  right?: ReactNode
}

export default function PageHeader({ title, right }: PageHeaderProperties) {
  const dispatch = useAppDispatch()
  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.burger}
        aria-label="Открыть меню"
        onClick={() => dispatch(toggleSidebar())}
      >
        <MenuIcon />
      </button>
      <h1 className={styles.title}>{title}</h1>
      {isMock && <div className={styles.mock}>Демо-режим: моковые данные</div>}
      <div className={styles.right}>{right}</div>
    </header>
  )
}
