import { useRef, useState } from 'react'
import { dataApi } from '../../api/dataApi'
import Button from '../../components/Button/Button'
import Card from '../../components/Card/Card'
import FormAlert from '../../components/FormAlert/FormAlert'
import { FileIcon } from '../../components/icons'
import { saveBlob } from '../../utils/download'
import { validateXlsxFile } from '../../utils/xlsxFile'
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

  const busy = phase === 'uploading'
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
    } catch (e) {
      setError(describeDataError(e, 'template'))
    } finally {
      setTemplateLoading(false)
    }
  }

  const upload = async () => {
    if (!file || busy) return
    setPhase('uploading')
    setError(null)
    try {
      await dataApi.upload(file)
      setPhase('done')
    } catch (e) {
      setPhase('selected') // файл остаётся выбранным: можно повторить или взять другой
      setError(describeDataError(e, 'upload'))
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
            if (picked) onPick(picked)
            e.target.value = '' // тот же файл можно выбрать повторно
          }}
        />
        <Dropzone
          fileName={file?.name ?? null}
          status={STATUS[phase]}
          disabled={busy}
          onOpen={openFileDialog}
          onDropFile={onPick}
        />
        <div className={styles.actions}>
          <Button className={styles.wide} onClick={openFileDialog} disabled={busy}>
            <FileIcon size={18} />
            {phase === 'selected' ? 'Другой файл' : 'Выбрать файл'}
          </Button>
          <Button variant="primary" className={styles.widePrimary} onClick={() => void upload()} disabled={phase !== 'selected'}>
            {busy ? 'Обновляю…' : 'Обновить данные'}
          </Button>
        </div>
      </Card>

      {error ? (
        <FormAlert className={styles.result}>{error}</FormAlert>
      ) : phase === 'done' ? (
        <FormAlert kind="success" className={styles.result}>
          Данные успешно обновлены. Предыдущий XLSX заменён.
        </FormAlert>
      ) : (
        <div className={styles.note}>Удалять старые данные вручную не нужно: файл перезаписывается при успешном обновлении.</div>
      )}
    </div>
  )
}
