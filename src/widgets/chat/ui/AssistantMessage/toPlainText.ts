import type { AssistantChatMessage, CellValue } from '@/entities/conversation'

const cellText = (key: string, cells: Record<string, CellValue>) => cells[key] ?? ''

function tableBlock(table: NonNullable<AssistantChatMessage['table']>): string {
  const header = table.columns.map((c) => c.label).join('\t')
  const rows = table.rows.map((r) => table.columns.map((c) => cellText(c.key, r.cells)).join('\t'))
  return [header, ...rows].join('\n')
}

function chartBlock(chart: NonNullable<AssistantChatMessage['chart']>): string {
  const header = ['', ...chart.series.map((s) => s.label)].join('\t')
  const rows = chart.categories.map((c) => [c.label, ...chart.series.map((s) => c.values[s.key] ?? '')].join('\t'))
  return [chart.title, [header, ...rows].join('\n')].filter(Boolean).join('\n')
}

/**
Плоский текст ответа для копирования: заголовок, текст, таблица, график, заметка.
*/
export function toPlainText(m: AssistantChatMessage): string {
  const blocks: (string | null)[] = [m.title, m.text, m.table ? tableBlock(m.table) : null, m.chart ? chartBlock(m.chart) : null, m.notice?.text ?? null]
  return blocks.filter(Boolean).join('\n\n')
}
