export type ApiCellValue = string | number | null

export interface ApiTableColumn {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  accent?: boolean
}

export interface ApiTableRow {
  cells: Record<string, ApiCellValue>
  highlight?: boolean
}

export interface ApiTable {
  columns: ApiTableColumn[]
  rows: ApiTableRow[]
}

export interface ApiChartSeries {
  key: string
  label: string
}

export interface ApiChartCategory {
  label: string
  values: Record<string, number | null>
}


export interface ApiChart {
  type?: 'bar'
  title?: string

  unit?: string
  series: ApiChartSeries[]
  categories: ApiChartCategory[]
}

export interface ApiAction {
  type: 'ask' | 'navigate'
  label: string
  question?: string
  to?: string
}

export interface ApiAnalysis {
  status?: 'ok' | 'completed' | 'insufficient_data' | 'error'
  context?: { period?: string; enterprises?: string[] }
  title?: string
  text?: string
  table?: ApiTable
  chart?: ApiChart
  notice?: { kind: 'info' | 'warning'; text: string }
  actions?: ApiAction[]
}

export interface ApiMessage {
  id: number
  conversation_id: number
  role: 'user' | 'assistant'
  content: string
  analysis_plan?: Record<string, unknown> | null
  result_data?: ApiAnalysis | null
  created_at: string
  is_saved?: boolean
}

export interface ApiConversation {
  id: number
  title: string
  created_at: string
  updated_at: string
}

export interface ApiConversationDetail extends ApiConversation {
  messages: ApiMessage[]
}

export interface ApiLoginResponse {
  access_token: string
  token_type?: 'bearer'
  expires_in: number
}

export type UserRole = 'user' | 'admin' | 'premium_admin' | 'superadmin'

export interface ApiUser {
  id: number
  email: string
  created_at: string
  is_admin?: boolean
  role?: UserRole
}