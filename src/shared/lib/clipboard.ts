import copy from 'clipboard-copy'

/**
Копирование в буфер обмена; false — не удалось (clipboard-copy сама пробует fallback через execCommand).
*/
export async function copyText(text: string): Promise<boolean> {
  try {
    await copy(text)
    return true
  } catch {
    return false
  }
}
