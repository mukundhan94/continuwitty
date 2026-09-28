import { apiJson } from './http'
import type { UserProfile } from './types'

export interface AccountRecord extends UserProfile { is_active: boolean }
// The server restricts this directory to administrators. Manual IDs remain usable
// when a directory page does not include the desired account.
export function listAccounts() {
  return apiJson<AccountRecord[]>('/api/v1/users?limit=500&offset=0')
}

export interface DirectoryFilter { q: string; status: 'all' | 'active' | 'inactive'; offset: number }
export interface AccountUpdate { role?: UserProfile['role']; is_active?: boolean }
export function searchAccounts(filter: DirectoryFilter) {
  const params = new URLSearchParams({ q: filter.q, status: filter.status, offset: String(filter.offset), limit: '50' })
  return apiJson<AccountRecord[]>(`/api/v1/users?${params}`)
}
export function updateAccount(id: string, update: AccountUpdate) {
  return apiJson<AccountRecord>(`/api/v1/users/${id}`, { method: 'PATCH', body: JSON.stringify(update) })
}
