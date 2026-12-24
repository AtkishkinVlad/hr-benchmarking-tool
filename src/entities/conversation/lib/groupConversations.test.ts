import { describe, expect, it } from 'vitest'
import { groupConversations } from './groupConversations'
import type { Conversation } from '../model/types'

let seq = 0
function conv(title: string, updatedAt: string): Conversation {
  return { id: String(++seq), title, updatedAt, isNew: false }
}

const NOW = new Date('2026-09-26T12:00:00')

describe('groupConversations', () => {
  it('раскладывает по бакетам сегодня/вчера/неделя', () => {
    const items = [
      conv('утро сегодня', '2026-09-26T08:00:00Z'),
      conv('вчера', '2026-09-25T18:00:00Z'),
      conv('три дня назад', '2026-09-23T09:00:00Z'),
    ]
    const groups = groupConversations(items, '', NOW)
    expect(groups.map((g) => g.key)).toEqual(['today', 'yesterday', 'week'])
    expect(groups[0].items[0].title).toBe('утро сегодня')
  })

  it('старше недели без запроса не попадает ни в один бакет', () => {
    const items = [conv('давно', '2026-09-01T09:00:00Z')]
    expect(groupConversations(items, '', NOW)).toEqual([])
  })

  it('с запросом старые попадают в «Ранее» и фильтруется по названию', () => {
    const items = [
      conv('текучесть севера', '2026-09-01T09:00:00Z'),
      conv('численность', '2026-09-02T09:00:00Z'),
    ]
    const groups = groupConversations(items, 'текучесть', NOW)
    expect(groups).toHaveLength(1)
    expect(groups[0].key).toBe('older')
    expect(groups[0].items.map((c) => c.title)).toEqual(['текучесть севера'])
  })

  it('сортировка внутри бакета по убыванию даты', () => {
    const items = [
      conv('раньше', '2026-09-26T08:00:00Z'),
      conv('позже', '2026-09-26T10:00:00Z'),
    ]
    const groups = groupConversations(items, '', NOW)
    expect(groups[0].items.map((c) => c.title)).toEqual(['позже', 'раньше'])
  })

  it('пустой запрос возвращает всё', () => {
    const items = [conv('а', '2026-09-26T08:00:00Z')]
    expect(groupConversations(items, ' '.repeat(3), NOW)).toHaveLength(1)
  })
})
