import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog'
import * as Dialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import styles from './Modal.module.css'

interface ModalProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  title: ReactNode
  /**
  Описание — штатный aria-describedby контент диалога.
  */
  description?: ReactNode
  children: ReactNode
  /**
  data-testid на контейнере диалога (e2e-селекторы).
  */
  testId?: string
  /**
  alertdialog — для блокирующих уведомлений (истёкшая сессия и пр.),
  role="alertdialog" вместо role="dialog".
  */
  alert?: boolean
  className?: string
}

function DialogModal({ open, onOpenChange, title, description, children, testId, className }: Omit<ModalProps, 'alert'>) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.backdrop} />
        <Dialog.Content className={`${styles.dialog}${className ? ` ${className}` : ''}`} data-testid={testId}>
          <Dialog.Title className={styles.title}>{title}</Dialog.Title>
          {description && <Dialog.Description className={styles.text}>{description}</Dialog.Description>}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function AlertModal({ open, onOpenChange, title, description, children, testId, className }: Omit<ModalProps, 'alert'>) {
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay className={styles.backdrop} />
        <AlertDialogPrimitive.Content
          className={`${styles.dialog}${className ? ` ${className}` : ''}`}
          data-testid={testId}
        >
          <AlertDialogPrimitive.Title className={styles.title}>{title}</AlertDialogPrimitive.Title>
          {description && (
            <AlertDialogPrimitive.Description className={styles.text}>{description}</AlertDialogPrimitive.Description>
          )}
          {children}
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  )
}

/**
Headless-адаптер над Radix Dialog / AlertDialog.
Focus trap, focus return, Escape, aria-атрибуты — на стороне Radix,
внешний вид — на наших CSS Modules.
*/
export default function Modal(props: ModalProps) {
  return props.alert ? <AlertModal {...props} /> : <DialogModal {...props} />
}
