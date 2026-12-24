import { saveAs } from 'file-saver'
import { parse as parseContentDisposition } from 'content-disposition'

/**
Скачивание файлов и разбор имени файла из Content-Disposition.
*/
export class Downloads {
  private static readonly DEFAULT_TEMPLATE_NAME = 'hr_data_template.xlsx'

  static save(blob: Blob, filename: string): void {
    saveAs(blob, filename)
  }

  static filenameFromHeaders(header: unknown): string {
    if (typeof header !== 'string') {
      return this.DEFAULT_TEMPLATE_NAME
    }
    try {
      const parsed = parseContentDisposition(header)
      const filename = parsed.parameters.filename
      if (typeof filename === 'string' && filename) {
        return filename
      }
    } catch {
      // неполный/невалидный заголовок — ниже fallback на простой filename=
    }
    const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header)
    return plain ? plain[1].trim() : this.DEFAULT_TEMPLATE_NAME
  }
}
