import dayjs from 'dayjs'
import dayjsUtc from 'dayjs/plugin/utc'

dayjs.extend(dayjsUtc)

/**
Парсинг дат API. Контракт с бэкендом: значение без явной зоны (naive) трактуется как UTC.
*/
export class Dates {
  private static readonly HAS_TZ = /(Z|[+-]\d{2}:?\d{2})$/i
  private static readonly NAIVE_DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d/
  private static readonly DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

  static parse(value: string | null | undefined): Date | null {
    if (!value) {
      return null
    }
    const s = value.trim()
    const treatAsUtc =
      !this.HAS_TZ.test(s) && (this.NAIVE_DATETIME.test(s) || this.DATE_ONLY.test(s))
    const parsed = treatAsUtc ? dayjs.utc(s.replace(' ', 'T')) : dayjs(s)
    return parsed.isValid() ? parsed.toDate() : null
  }
}
