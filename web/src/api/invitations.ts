import { apiJson } from './http'
export interface Invitation {
  invitation_id: string; username: string; project_id: string; project_role: 'viewer' | 'editor'
  expires_at: string; created_at: string; revoked_at: string | null; accepted_at: string | null
}
export interface InvitationInput { username: string; project_id: string; project_role: 'viewer' | 'editor'; expires_in_days: number }
export function listInvitations(offset = 0) { return apiJson<Invitation[]>(`/api/v1/invitations?offset=${offset}`) }
export function createInvitation(input: InvitationInput) { return apiJson<{ invitation: Invitation; token: string }>('/api/v1/invitations', { method: 'POST', body: JSON.stringify(input) }) }
export function revokeInvitation(id: string) { return apiJson<Invitation>(`/api/v1/invitations/${id}/revoke`, { method: 'POST', body: '{}' }) }
export function inspectInvitation(token: string) { return apiJson<Invitation>('/api/v1/invitations/inspect', { method: 'POST', body: JSON.stringify({ token }) }) }
export function acceptInvitation(token: string, password: string) { return apiJson<{ username: string }>('/api/v1/invitations/accept', { method: 'POST', body: JSON.stringify({ token, password }) }) }
export function invitationStatus(item: Invitation) {
  if (item.accepted_at) return 'Accepted'
  if (item.revoked_at) return 'Revoked'
  return new Date(item.expires_at).getTime() <= Date.now() ? 'Expired' : 'Pending'
}
