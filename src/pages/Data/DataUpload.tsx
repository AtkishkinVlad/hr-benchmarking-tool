import { useRef, useState } from 'react'
import { dataApi } from '@/entities/conversation'
import { Button, Card, FileIcon, FormAlert } from '@/shared/ui'
import { saveBlob } from '@/shared/lib'
import { validateXlsxFile } from '@/shared/lib'
import Dropzone from './Dropzone'
import { describeDataError } from './errors'
import styles from './DataUpload.module.css'

type Phase = 'empty' | 'selected' | 'uploading' | 'done'

const STATUS: Record<Phase, string> = {
  empty: 'Поддерживается формат .xlsx',
  selected: 'Файл выбран · готов к проверке',
  uploading: 'Загружаю и проверяю файл…',
  done: 'Файл обработан',
}

export default function DataUpload() {
  const [phase, setPhase] = useState<Phase>('empty')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [templateLoading, setTemplateLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const isBusy = phase === 'uploading'
  const openFileDialog = () => input.current?.click()

  const onPick = (picked: File) => {
    const problem = validateXlsxFile(picked)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setFile(picked)
    setPhase('selected')
  }

  const downloadTemplate = async () => {
    setTemplateLoading(true)
    setError(null)
    try {
      const { blob, filename } = await dataApi.downloadTemplate()
      saveBlob(blob, filename)
    } catch (error_) {
      setError(describeDataError(error_, 'template'))
    } finally {
      setTemplateLoading(false)
    }
  }

  const upload = async () => {
    if (!file || isBusy) {return}
    setPhase('uploading')
    setError(null)
    try {
      await dataApi.upload(file)
      setPhase('done')
    } catch (error_) {
      setPhase('selected') // файл остаётся выбранным: можно повторить или взять другой
      setError(describeDataError(error_, 'upload'))
    }
  }

  return (
    <div className={styles.stack}>
      <Card
        className={styles.template}
        title="1. Скачать шаблон"
        description="Скачайте XLSX-шаблон и заполните его актуальными данными. Сохраняйте структуру столбцов."
      >
        <div>
          <Button className={styles.wide} onClick={() => void downloadTemplate()} disabled={templateLoading}>
            <FileIcon size={18} />
            {templateLoading ? 'Скачиваю…' : 'Скачать шаблон XLSX'}
          </Button>
        </div>
      </Card>

      <Card
        className={styles.upload}
        title="2. Обновить базу данных"
        description="Загрузите заполненный XLSX-файл. Новые данные полностью заменят предыдущие."
      >
        <input
          ref={input}
          type="file"
          accept=".xlsx,text/xlsx"
          hidden
          onChange={(e) => {
            const picked = e.target.files?.[0]
            if (picked) {onPick(picked)}
            e.target.value = '' // тот же файл можно выбрать повторно
          }}
        />
        <Dropzone
          fileName={file?.name ?? null}
          status={STATUS[phase]}
          disabled={isBusy}
          onOpen={openFileDialog}
          onDropFile={onPick}
        />
        <div className={styles.actions}>
          <Button className={styles.wide} onClick={openFileDialog} disabled={isBusy}>
            <FileIcon size={18} />
            {phase === 'selected' ? 'Другой файл' : 'Выбрать файл'}
          </Button>
          <Button variant="primary" className={styles.widePrimary} onClick={() => void upload()} disabled={phase !== 'selected'}>
            {isBusy ? 'Обновляю…' : 'Обновить данные'}
          </Button>
        </div>
      </Card>

      {error ? (
        <FormAlert className={styles.result}>{error}</FormAlert>
      ) : (phase === 'done' ? (
        <FormAlert kind="success" className={styles.result}>
          Данные успешно обновлены. Предыдущий XLSX заменён.
        </FormAlert>
      ) : (
        <div className={styles.note}>Удалять старые данные вручную не нужно: файл перезаписывается при успешном обновлении.</div>
      ))}
    </div>
  )
}
