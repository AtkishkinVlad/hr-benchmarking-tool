import dayjs from 'dayjs'
import type { Conversation } from '../model/types'
import { Dates } from '@/shared/lib/date'

export interface ConversationGroup {
  key: string
  label: string
  items: Conversation[]
}

interface BucketSpec {
  key: string
  label: string
  min: number
}

const bucketSpecs = (today: dayjs.Dayjs, withOlder: boolean): BucketSpec[] => [
  { key: 'today', label: 'Сегодня', min: today.valueOf() },
  { key: 'yesterday', label: 'Вчера', min: today.subtract(1, 'day').valueOf() },
  { key: 'week', label: 'Предыдущие 7 дней', min: today.subtract(7, 'day').valueOf() },
  ...(withOlder ? [{ key: 'older', label: 'Ранее', min: -Infinity }] : []),
]

const bucketKeyOf = (timestamp: number, specs: BucketSpec[]) => specs.find((s) => timestamp >= s.min)?.key

export function groupConversations(
  items: Conversation[],
  query = '',
  now: Date = new Date(),
): ConversationGroup[] {
  const q = query.trim().toLowerCase()
  const specs = bucketSpecs(dayjs(now).startOf('day'), q !== '')

  const source = q ? items.filter((c) => (c.title || 'Новый диалог').toLowerCase().includes(q)) : items

  // группировка по временным корзинам: одна сортировка, дальше чистая раскладка по ключу
  const byTimestamp = (a: Conversation, b: Conversation) =>
    (Dates.parse(b.updatedAt)?.getTime() ?? now.getTime()) - (Dates.parse(a.updatedAt)?.getTime() ?? now.getTime())
  const grouped = new Map<string, Conversation[]>()
  for (const c of source.toSorted(byTimestamp)) {
    const key = bucketKeyOf(Dates.parse(c.updatedAt)?.getTime() ?? now.getTime(), specs)
    if (!key) {
      continue
    }
    const list = grouped.get(key)
    if (list) {
      list.push(c)
    } else {
      grouped.set(key, [c])
    }
  }

  // порядок и лейблы корзин — из спецификаций, пустые отсекаются
  return specs
    .filter((s) => grouped.has(s.key))
    .map((s) => ({ key: s.key, label: s.label, items: grouped.get(s.key) ?? [] }))
}
