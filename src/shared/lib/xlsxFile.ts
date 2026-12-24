// Верхняя граница размера XLSX на стороне интерфейса
export const MAX_XLSX_BYTES = 50 * 1024 * 1024

export function validateXlsxFile(file: { name: string; size: number }): string | null {
  if (!/\.xlsx$/i.test(file.name)) {return 'Поддерживается только формат .xlsx.'}
  if (file.size === 0) {return 'Файл пустой.'}
  if (file.size > MAX_XLSX_BYTES) {return `Файл больше ${MAX_XLSX_BYTES / 1024 / 1024} МБ.`}
  return null
}
