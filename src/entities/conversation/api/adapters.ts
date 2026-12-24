import type {
  AssistantChatMessage,
  ChatMessage,
  Conversation,
  MessageAction,
  TableData,
  ChartData,
  UserChatMessage,
} from '../model/types'
import type {
  ApiAction,
  ApiAnalysis,
  ApiChart,
  ApiConversation,
  ApiMessage,
  ApiTable,
} from '@/shared/api/types'

function normalizeChart(c: ApiChart | undefined): ChartData | null {
  if (!c) {
    return null
  }
  if (c.type && c.type !== 'bar') {
    return null
  }
  if (c.series.length === 0 || c.categories.length === 0) {
    return null
  }
  return {
    title: c.title ?? null,
    unit: c.unit ?? '',
    series: c.series.map((s) => ({ key: s.key, label: s.label })),
    categories: c.categories.map((cat) => ({ label: cat.label, values: cat.values })),
  }
}

export function normalizeConversation(raw: ApiConversation): Conversation {
  return {
    id: String(raw.id),
    title: (raw.title ?? '').trim(),
    updatedAt: raw.updated_at ?? raw.created_at ?? null,
    isNew: false,
  }
}

function buildMeta(context: ApiAnalysis['context']): string {
  return context ? [context.period, context.enterprises?.join(', ')].filter(Boolean).join(' · ') : ''
}

function normalizeAction(a: ApiAction): MessageAction | null {
  if (!a.label) {
    return null
  }
  if (a.type === 'navigate') {
    return a.to ? { type: 'navigate', label: a.label, to: a.to } : null
  }
  return { type: 'ask', label: a.label, question: a.question ?? a.label }
}

function normalizeTable(t: ApiTable | undefined): TableData | null {
  if (!t || t.columns.length === 0) {
    return null
  }
  return {
    columns: t.columns.map((c) => ({ key: c.key, label: c.label, align: c.align, accent: Boolean(c.accent) })),
    rows: t.rows.map((r, index) => ({ id: String(index), cells: r.cells, highlight: Boolean(r.highlight) })),
  }
}

function baseAssistant(id: string, status: AssistantChatMessage['status']): AssistantChatMessage {
  return {
    id,
    apiId: null,
    role: 'assistant',
    status,
    meta: '',
    title: null,
    text: '',
    table: null,
    chart: null,
    notice: null,
    actions: [],
    isSaved: false,
    question: null,
    detail: null,
    createdAt: null,
  }
}

export function makePendingAssistant(id: string, question: string): AssistantChatMessage {
  return { ...baseAssistant(id, 'pending'), question }
}

export function makeErrorAssistant(
  id: string,
  question: string,
  detail: string | null,
  meta?: { apiId?: string | null; createdAt?: string | null },
): AssistantChatMessage {
  return {
    ...baseAssistant(id, 'error'),
    question,
    detail,
    apiId: meta?.apiId ?? null,
    createdAt: meta?.createdAt ?? null,
  }
}

export function makeUserMessage(id: string, text: string, createdAt: string | null = null): UserChatMessage {
  return { id, role: 'user', text, createdAt }
}

export function makeAssistant(raw: ApiMessage, question: string | null): AssistantChatMessage {
  const a = raw.result_data ?? undefined
  const apiId = String(raw.id)
  const text =
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- намеренный fallback по falsy: пустой content подменяется текстом из result_data
    raw.content || a?.text || ''
  if (a?.status === 'error' || (!a && !text)) {
    return { ...makeErrorAssistant(apiId, question ?? '', null, { apiId, createdAt: raw.created_at }) }
  }
  return {
    ...baseAssistant(apiId, a?.status === 'insufficient_data' ? 'insufficient_data' : 'ok'),
    apiId,
    meta: buildMeta(a?.context),
    title: a?.title ?? null,
    text,
    table: normalizeTable(a?.table),
    chart: normalizeChart(a?.chart),
    notice: a?.notice ? { kind: a.notice.kind, text: a.notice.text } : null,
    actions: (a?.actions ?? []).map(normalizeAction).filter((x): x is MessageAction => x !== null),
    isSaved: Boolean(raw.is_saved),
    question,
    createdAt: raw.created_at,
  }
}

export function normalizeUserMessage(raw: ApiMessage): UserChatMessage {
  return makeUserMessage(String(raw.id), raw.content, raw.created_at)
}

export function normalizeMessages(list: ApiMessage[]): ChatMessage[] {
  // текст последнего вопроса — контекст для ассистентских ответов (в т.ч. следующих подряд)
  let question: string | null = null
  return list.flatMap((m, index) => {
    if (m.role !== 'user') {
      return [makeAssistant(m, question)]
    }
    const pair: ChatMessage[] = [normalizeUserMessage(m)]
    question = m.content
    if (list[index + 1]?.role === 'assistant') {
      return pair // ответ на вопрос нормализуется на следующей итерации
    }
    // сервер не вернул ответа на этот вопрос — подставляем ошибочный ассистентский ответ
    pair.push({ ...makeErrorAssistant(`${m.id}:a`, m.content, null, { createdAt: m.created_at }) })
    return pair
  })
}

export function findAnswerAfter(list: ApiMessage[], userMessageId: number | string): ApiMessage | null {
  const index = list.findIndex((m) => String(m.id) === String(userMessageId))
  return index === -1 ? null : list.slice(index + 1).find((m) => m.role === 'assistant') ?? null;
}
