/**
Проверка XLSX-файла перед загрузкой.
*/
export class XlsxFiles {
  /**
  Верхняя граница размера XLSX на стороне интерфейса.
  */
  static readonly MAX_BYTES = 50 * 1024 * 1024

  /**
  Возвращает текст проблемы или null, если файл подходит.
  */
  static validate(file: { name: string; size: number }): string | null {
    if (!/\.xlsx$/i.test(file.name)) {
      return 'Поддерживается только формат .xlsx.'
    }
    if (file.size === 0) {
      return 'Файл пустой.'
    }
    if (file.size > this.MAX_BYTES) {
      return `Файл больше ${this.MAX_BYTES / 1024 / 1024} МБ.`
    }
    return null
  }
}
