import type {
  AssistantChatMessage,
  ChatMessage,
  Conversation,
  MessageAction,
  TableData,
  ChartData,
  UserChatMessage,
} from '../types/chat'
import type {
  ApiAction,
  ApiAnalysis,
  ApiChart,
  ApiConversation,
  ApiLoginResponse,
  ApiMessage,
  ApiTable,
  ApiUser,
} from './types'
import type { AuthUser } from '../types/auth'

function normalizeChart(c: ApiChart | undefined): ChartData | null {
  if (!c || (c.type && c.type !== 'bar') || c.series.length === 0 || c.categories.length === 0) return null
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

const PREMIUM_ROLES = new Set(['superadmin', 'premium_admin']) //лишнее поменять
const ADMIN_ROLES = new Set(['admin', ...PREMIUM_ROLES])
const ROLE_LABELS: Record<string, string> = {
  user: 'Пользователь',
  admin: 'Администратор',
  superadmin: 'Премиум-администратор',
  premium_admin: 'Премиум-администратор',
}

export function normalizeUser(raw: ApiUser): AuthUser {
  const role = raw.role?.toLowerCase() ?? ''
  const isPremium = PREMIUM_ROLES.has(role)
  const isAdmin = isPremium || (raw.is_admin ?? ADMIN_ROLES.has(role))
  return {
    id: String(raw.id),
    email: raw.email,
    isAdmin,
    isPremium,
    roleLabel: ROLE_LABELS[role] ?? (isAdmin ? 'Администратор' : 'Пользователь'),
  }
}

export function extractToken(raw: ApiLoginResponse): string | null {
  return raw.access_token || null
}

function buildMeta(ctx: ApiAnalysis['context']): string {
  if (!ctx) return ''
  return [ctx.period, ctx.enterprises?.join(', ')].filter(Boolean).join(' · ')
}

function normalizeAction(a: ApiAction): MessageAction | null {
  if (!a.label) return null
  if (a.type === 'navigate') return a.to ? { type: 'navigate', label: a.label, to: a.to } : null
  return { type: 'ask', label: a.label, question: a.question ?? a.label }
}

function normalizeTable(t: ApiTable | undefined): TableData | null {
  if (!t || t.columns.length === 0) return null
  return {
    columns: t.columns.map((c) => ({ key: c.key, label: c.label, align: c.align, accent: Boolean(c.accent) })),
    rows: t.rows.map((r, i) => ({ id: i, cells: r.cells, highlight: Boolean(r.highlight) })),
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

export function makeErrorAssistant(id: string, question: string, detail: string | null): AssistantChatMessage {
  return { ...baseAssistant(id, 'error'), question, detail }
}

export function makeUserMessage(id: string, text: string, createdAt: string | null = null): UserChatMessage {
  return { id, role: 'user', text, createdAt }
}

export function makeAssistant(raw: ApiMessage, question: string | null): AssistantChatMessage {
  const a = raw.result_data ?? undefined
  const apiId = String(raw.id)
  const text = raw.content || a?.text || ''
  if (a?.status === 'error' || (!a && !text)) {
    return { ...makeErrorAssistant(apiId, question ?? '', null), apiId, createdAt: raw.created_at }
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
  const out: ChatMessage[] = []
  let lastQuestion: ApiMessage | null = null
  let answered = true
  const closeUnanswered = () => {
    if (lastQuestion && !answered) {
      out.push({ ...makeErrorAssistant(`${lastQuestion.id}:a`, lastQuestion.content, null), createdAt: lastQuestion.created_at })
    }
  }
  for (const m of list) {
    if (m.role === 'user') {
      closeUnanswered()
      out.push(normalizeUserMessage(m))
      lastQuestion = m
      answered = false
    } else {
      out.push(makeAssistant(m, lastQuestion?.content ?? null))
      answered = true
    }
   }
  closeUnanswered()
  return out
 }

export function findAnswerAfter(list: ApiMessage[], userMessageId: number | string): ApiMessage | null {
  const i = list.findIndex((m) => String(m.id) === String(userMessageId))
  if (i < 0) return null
  return list.slice(i + 1).find((m) => m.role === 'assistant') ?? null
}
