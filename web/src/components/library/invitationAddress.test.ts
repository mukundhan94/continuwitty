import { beforeEach, expect, it } from 'vitest'
import { invitationOrigin, rememberInvitationAddress, savedInvitationAddress } from './invitationAddress'
beforeEach(() => localStorage.clear())
it.each(['https://context.example.com', 'http://my-mac.local:8000', 'http://192.168.1.24:8000', 'http://[2001:db8::1]:8000'])('accepts reachable server origins: %s', address => {
  expect(invitationOrigin(` ${address}/ `)).toBe(address)
})
it.each(['ftp://example.com', 'https://user:pass@example.com', 'https://example.com/path', 'https://example.com?token=x', 'https://example.com#token', 'http://0.0.0.0:8000', 'http://[::]:8000', 'not a URL'])('rejects invalid origins: %s', address => {
  expect(() => invitationOrigin(address)).toThrow()
})
it('remembers only the selected server address for later invitations', () => {
  expect(savedInvitationAddress()).toBe(window.location.origin)
  rememberInvitationAddress('https://context.example.com')
  expect(savedInvitationAddress()).toBe('https://context.example.com')
})
