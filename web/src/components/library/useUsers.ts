import { useCallback, useEffect, useState } from 'react'
import { searchAccounts, updateAccount, type AccountRecord, type AccountUpdate, type DirectoryFilter } from '../../api/users'
import { describeError } from '../../utils/errors'

export function useUsers() {
  const [filter, setFilter] = useState<DirectoryFilter>({ q: '', status: 'all', offset: 0 })
  const [accounts, setAccounts] = useState<AccountRecord[]>([])
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false)
  const [error, setError] = useState(''), [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setAccounts(await searchAccounts(filter)) }
    catch (failure) { setError(describeError(failure)) }
    finally { setLoading(false) }
  }, [filter])
  useEffect(() => { void load() }, [load])
  async function update(account: AccountRecord, changes: AccountUpdate) {
    setBusy(true); setError(''); setNotice('')
    try {
      const updated = await updateAccount(account.user_id, changes)
      setAccounts(previous => previous.map(item => item.user_id === updated.user_id ? updated : item))
      await load(); setNotice(`Updated ${updated.username}.`)
      return true
    } catch (failure) { setError(describeError(failure)); return false }
    finally { setBusy(false) }
  }
  return { filter, setFilter, accounts, loading, busy, error, notice, load, update }
}
