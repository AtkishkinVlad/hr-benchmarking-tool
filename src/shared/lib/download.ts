export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const DEFAULT_TEMPLATE_NAME = 'hr_data_template.xlsx'

export function filenameFromHeaders(header: unknown): string {
  if (typeof header !== 'string') {return DEFAULT_TEMPLATE_NAME}
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header)
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replaceAll(/^"|"$/g, ''))
    } catch {
      // незакодированное значение filename* — ниже fallback на filename=
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header)
  return plain ? plain[1].trim() : DEFAULT_TEMPLATE_NAME
}
