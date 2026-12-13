const addressKey = 'continuwitty.invitation-server-address'

function parseAddress(value: string): URL {
  try { return new URL(value.trim()) }
  catch { throw new Error('Enter a complete server address, such as https://context.example.com.') }
}
export function invitationOrigin(value: string): string {
  const url = parseAddress(value)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Use an HTTP or HTTPS server address.')
  ensureOriginOnly(url)
  if (['0.0.0.0', '[::]'].includes(url.hostname)) throw new Error('Use a reachable hostname or LAN IP, not a listen address such as 0.0.0.0.')
  return url.origin
}
export function savedInvitationAddress(): string {
  try { return localStorage.getItem(addressKey) || window.location.origin }
  catch { return window.location.origin }
}
export function rememberInvitationAddress(address: string) {
  try { localStorage.setItem(addressKey, address) } catch { /* Storage is optional. */ }
}

function ensureOriginOnly(url: URL) {
  if ([url.username, url.password, url.search, url.hash].some(Boolean)) throw new Error('The server address cannot contain credentials, a query, or a fragment.')
  if (url.pathname !== '/') throw new Error('Use the server address without a path.')
}
