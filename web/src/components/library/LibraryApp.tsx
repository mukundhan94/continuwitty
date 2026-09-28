import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getSessionProfile, loginWithPassword, logoutCurrentUser } from '../../api/auth'
import { ApiError } from '../../api/http'
import type { UserProfile } from '../../api/types'
import { describeError } from '../../utils/errors'
import { LoginView } from '../LoginView'
import { DraftContext } from './draftContext'
import { Content, Empty, ErrorMessage, Message, Secondary, Shell } from './styles'
import { LibraryPage } from './LibraryPage'
import { LibrarySidebar } from './LibrarySidebar'
import { useLibraryProjects } from './useLibraryProjects'

function useLibraryAuth() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [checking, setChecking] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [unavailable, setUnavailable] = useState(false)
  const check = useCallback(async () => {
    setChecking(true); setError(''); setUnavailable(false)
    try { setUser(await getSessionProfile()) }
    catch (failure) { if (!(failure instanceof ApiError && failure.status === 401)) { setUnavailable(true); setError(describeError(failure)) } }
    finally { setChecking(false) }
  }, [])
  useEffect(() => { void check() }, [check])
  async function login(username: string, password: string) {
    setBusy(true); setError('')
    try { await loginWithPassword(username, password); setUser(await getSessionProfile()) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  async function logout() {
    setBusy(true); setError('')
    try { await logoutCurrentUser(); setUser(null) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return { user, checking, busy, error, unavailable, check, login, logout }
}

export function LibraryApp() {
  const auth = useLibraryAuth()
  const location = useLocation()
  if (auth.checking) return <Content><Message role="status">Opening your workspace…</Message></Content>
  if (auth.unavailable) return <Content><Empty><h2>Workspace unavailable</h2><ErrorMessage>{auth.error}</ErrorMessage><button onClick={() => void auth.check()}>Try again</button></Empty></Content>
  if (!auth.user && location.pathname === '/app/workspace') return <Navigate to="/login" replace />
  if (!auth.user) return <LoginView isSubmitting={auth.busy} error={auth.error || null} onSubmit={auth.login} />
  if (location.pathname === '/login') {
    return <Navigate to={postLoginDestination(location.search)} replace />
  }
  return <LibraryWorkspace user={auth.user} onLogout={auth.logout} authError={auth.error} />
}

function postLoginDestination(search: string) {
  const next = new URLSearchParams(search).get('next')
  return next?.startsWith('/app/') && !next.includes('\\') ? next : '/app/home'
}

function LibraryWorkspace({ user, onLogout, authError }: { user: UserProfile; onLogout: () => Promise<void>; authError: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [dirty, setDirty] = useState(false)
  const { projects, project, loading, error, load, setProject } = useLibraryProjects()
  function select(id: string) {
    if (dirty && !window.confirm('Discard unsaved changes?')) return
    setDirty(false); setProject(id); navigate('/app/engrams')
  }
  const path = location.pathname
  if (path.startsWith('/app/sessions')) return <Navigate to="/app/workspace" replace />
  return <DraftContext.Provider value={setDirty}><Shell>
    <LibrarySidebar user={user} path={path} project={project} projects={projects} loading={loading} dirty={dirty} onSelect={select} onLogout={onLogout} />
    <Content>{authError && <ErrorMessage>{authError}</ErrorMessage>}{error && <ErrorMessage>{error} <Secondary onClick={() => void load()}>Try again</Secondary></ErrorMessage>}
      {!error && <LibraryPage user={user} path={path} project={project} projects={projects} isAdmin={user.role === 'admin'} loading={loading} onRefresh={load} onSelect={select} onProjectChange={setProject} />}
    </Content>
  </Shell></DraftContext.Provider>
}
