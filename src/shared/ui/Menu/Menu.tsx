import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { ReactNode } from 'react'
import styles from './Menu.module.css'

interface MenuItemProps {
  children: ReactNode
  onSelect?: () => void
  disabled?: boolean
}

export function MenuItem({ children, onSelect, disabled }: MenuItemProps) {
  return (
    <DropdownMenu.Item className={styles.item} onSelect={onSelect} disabled={disabled}>
      {children}
    </DropdownMenu.Item>
  )
}

interface MenuProps {
  /**
  Кнопка-триггер. Стили триггера — у потребителя или через className на Button.
  */
  trigger: ReactNode
  /**
  Содержимое выпадающего меню: MenuItem и/или произвольные блоки (заголовки и пр.).
  */
  children: ReactNode
  /**
  Открыть вверх от триггера (по умолчанию вниз).
  */
  side?: 'top' | 'bottom'
  contentClassName?: string
}

/**
Headless-адаптер над Radix DropdownMenu.
Логика (outside-click, Escape, focus, роли menu/menuitem) — на стороне Radix,
внешний вид — на наших CSS Modules.
*/
export function Menu({ trigger, children, side = 'bottom', contentClassName }: MenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={`${styles.menu}${contentClassName ? ` ${contentClassName}` : ''}`}
          side={side}
          sideOffset={4}
          collisionPadding={8}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
