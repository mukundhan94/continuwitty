import { apiJson } from './http'
import type { UserProfile } from './types'

export interface AccountRecord extends UserProfile { is_active: boolean }
// The server restricts this directory to administrators. Manual IDs remain usable
// when a directory page does not include the desired account.
export function listAccounts() {
  return apiJson<AccountRecord[]>('/api/v1/users?limit=500&offset=0')
}
