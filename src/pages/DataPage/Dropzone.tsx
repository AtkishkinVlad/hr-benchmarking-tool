import { useState } from 'react'
import type { DragEvent, KeyboardEvent } from 'react'
import { cx } from '../../utils/cx'
import { FileIcon, UploadIcon } from '../../components/icons'
import styles from './Dropzone.module.css'

interface DropzoneProps {
  fileName: string | null
  status: string
  disabled?: boolean
  onOpen: () => void
  onDropFile: (file: File) => void
}

export default function Dropzone({ fileName, status, disabled = false, onOpen, onDropFile }: DropzoneProps) {
  const [dragging, setDragging] = useState(false)

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (!disabled && file) onDropFile(file)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!disabled) onOpen()
    }
  }

  return (
    <div
      className={cx(styles.zone, dragging && styles.dragging, disabled && styles.disabled)}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label={fileName ? `Выбран файл ${fileName}. Выбрать другой` : 'Выбрать XLSX-файл'}
      onClick={() => !disabled && onOpen()}
      onKeyDown={onKeyDown}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <span className={styles.icon}>{fileName ? <FileIcon size={20} /> : <UploadIcon size={20} />}</span>
      <span className={styles.title}>{fileName ?? 'Перетащите XLSX-файл сюда или выберите файл'}</span>
      <span className={styles.sub}>{status}</span>
    </div>
  )
}
