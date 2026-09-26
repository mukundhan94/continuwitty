import { useEffect, useState } from 'react'
import { listAccounts, type AccountRecord } from '../../api/users'

export function useAccountDirectory(isAdmin: boolean) {
  const [accounts, setAccounts] = useState<AccountRecord[]>([])
  const [directoryError, setDirectoryError] = useState('')
  const [directoryLoading, setDirectoryLoading] = useState(isAdmin)
  useEffect(() => {
    if (!isAdmin) return
    let active = true
    listAccounts().then(items => { if (active) setAccounts(items) }).catch(() => { if (active) setDirectoryError('Account suggestions are unavailable. You can still paste an existing account ID.') }).finally(() => { if (active) setDirectoryLoading(false) })
    return () => { active = false }
  }, [isAdmin])
  return { accounts, directoryError, directoryLoading }
}
