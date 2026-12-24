export interface AuthUser {
  id: string
  email: string
  isAdmin: boolean
  isPremium: boolean
  roleLabel: string
}

export interface ActionError {
  text: string
  field: boolean
}
