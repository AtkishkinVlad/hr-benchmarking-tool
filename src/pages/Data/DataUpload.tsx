import { useRef, useState } from 'react'
import { dataApi } from '@/entities/conversation'
import { Button, Card, FileIcon, FormAlert } from '@/shared/ui'
import { Downloads, XlsxFiles } from '@/shared/lib'
import Dropzone from './Dropzone'
import { describeDataError } from './errors'
import { uploadViewState } from './model/uploadState'
import type { UploadPhase } from './model/uploadState'
import styles from './DataUpload.module.css'

const renderResult = (phase: UploadPhase, error: string | null) => {
  if (error) {
    return <FormAlert className={styles.result}>{error}</FormAlert>
  }
  if (phase === 'done') {
    return (
      <FormAlert kind="success" className={styles.result}>
        Данные успешно обновлены. Предыдущий XLSX заменён.
      </FormAlert>
    )
  }
  return <div className={styles.note}>Удалять старые данные вручную не нужно: файл перезаписывается при успешном обновлении.</div>
}

export default function DataUpload() {
  const [phase, setPhase] = useState<UploadPhase>('empty')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [templateLoading, setTemplateLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const view = uploadViewState(phase)
  const isBusy = view.isBusy
  const openFileDialog = () => input.current?.click()

  const onPick = (picked: File) => {
    const problem = XlsxFiles.validate(picked)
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
      Downloads.save(blob, filename)
    } catch (error_) {
      setError(describeDataError(error_, 'template'))
    } finally {
      setTemplateLoading(false)
    }
  }

  const upload = async () => {
    if (!file || isBusy) {
      return
    }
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
            if (picked) {
              onPick(picked)
            }
            e.target.value = '' // тот же файл можно выбрать повторно
          }}
        />
        <Dropzone
          fileName={file?.name ?? null}
          status={view.label}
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

      {renderResult(phase, error)}
    </div>
  )
}
