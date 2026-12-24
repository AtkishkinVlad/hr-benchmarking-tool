/**
Доменное состояние загрузки XLSX: фаза, подпись и агрегатная занятость.
*/
export type UploadPhase = 'empty' | 'selected' | 'uploading' | 'done'

export interface UploadViewState {
  phase: UploadPhase
  label: string
  isBusy: boolean
}

const LABELS: Record<UploadPhase, string> = {
  empty: 'Поддерживается формат .xlsx',
  selected: 'Файл выбран · готов к проверке',
  uploading: 'Загружаю и проверяю файл…',
  done: 'Файл обработан',
}

export function uploadViewState(phase: UploadPhase): UploadViewState {
  return { phase, label: LABELS[phase], isBusy: phase === 'uploading' }
}
