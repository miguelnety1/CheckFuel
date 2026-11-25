import { useCallback, useEffect, useState } from 'react'

export type Account = {
  id: number
  email: string
  displayName: string
  role: 'USER' | 'ADMIN'
}

export async function checkResponse(response: Response) {
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(error?.message || 'No se pudo completar la solicitud')
  }
}

export async function mutate(url: string, method: string, body?: BodyInit, contentType?: string) {
  const csrfResponse = await fetch('/api/v1/auth/csrf', { credentials: 'same-origin' })
  await checkResponse(csrfResponse)
  const csrf = await csrfResponse.json() as { headerName: string; token: string }
  const headers: Record<string, string> = { [csrf.headerName]: csrf.token }
  if (contentType) headers['Content-Type'] = contentType
  const response = await fetch(url, { method, body, headers, credentials: 'same-origin' })
  await checkResponse(response)
}

async function loadAccount(signal?: AbortSignal): Promise<{ account: Account | null; favoriteIds: string[] }> {
  const response = await fetch('/api/v1/auth/me', { signal, credentials: 'same-origin' })
  if (response.status === 401) return { account: null, favoriteIds: [] }
  await checkResponse(response)
  const account = await response.json() as Account
  const favoritesResponse = await fetch('/api/v1/favorites', { signal, credentials: 'same-origin' })
  await checkResponse(favoritesResponse)
  return { account, favoriteIds: await favoritesResponse.json() as string[] }
}

export function useAccount() {
  const [account, setAccount] = useState<Account | null>(null)
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const state = await loadAccount()
    setAccount(state.account)
    setFavoriteIds(state.favoriteIds)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadAccount(controller.signal).then((state) => {
      if (!controller.signal.aborted) {
        setAccount(state.account)
        setFavoriteIds(state.favoriteIds)
      }
    }).catch((exception: unknown) => {
      if (!controller.signal.aborted) {
        setError(exception instanceof Error ? exception.message : 'No se pudo cargar la cuenta')
      }
    }).finally(() => {
      if (!controller.signal.aborted) setIsLoading(false)
    })
    return () => controller.abort()
  }, [])

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true)
    setError(null)
    try {
      await action()
      return true
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'No se pudo completar la solicitud')
      try {
        await refresh()
      } catch {
        setAccount(null)
        setFavoriteIds([])
      }
      return false
    } finally {
      setIsBusy(false)
    }
  }

  const signIn = (email: string, password: string, displayName?: string) => run(async () => {
    if (displayName !== undefined) {
      await mutate('/api/v1/auth/register', 'POST', JSON.stringify({ email, password, displayName }), 'application/json')
    }
    await mutate('/api/v1/auth/login', 'POST', new URLSearchParams({ email, password }))
    await refresh()
  })

  const signOut = () => run(async () => {
    await mutate('/api/v1/auth/logout', 'POST')
    setAccount(null)
    setFavoriteIds([])
  })

  const toggleFavorite = (stationId: string) => run(async () => {
    const isFavorite = favoriteIds.includes(stationId)
    await mutate(`/api/v1/favorites/${encodeURIComponent(stationId)}`, isFavorite ? 'DELETE' : 'PUT')
    setFavoriteIds((current) => isFavorite ? current.filter((id) => id !== stationId) : [...current, stationId])
  })

  const updateAccount = (email: string, displayName: string, currentPassword: string, newPassword: string) => run(async () => {
    await mutate('/api/v1/auth/me', 'PUT', JSON.stringify({ email, displayName, currentPassword, newPassword }), 'application/json')
    setAccount(null)
    setFavoriteIds([])
  })

  const deleteAccount = (currentPassword: string) => run(async () => {
    await mutate('/api/v1/auth/me', 'DELETE', JSON.stringify({ currentPassword }), 'application/json')
    setAccount(null)
    setFavoriteIds([])
  })

  return { account, favoriteIds, isLoading, isBusy, error, signIn, signOut, toggleFavorite, updateAccount, deleteAccount }
}

export type AccountState = ReturnType<typeof useAccount>
