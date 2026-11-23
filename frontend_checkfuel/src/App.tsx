import './App.css'
import { useCallback, useEffect, useMemo, useState } from 'react'
import HomePage from './HomePage'
import AccountPage from './AccountPage'
import SettingsPage from './SettingsPage'
import { useTheme } from './components/hook/useTheme'
import { StationDetailPage } from './components/StationDetailPage'
import { AccountPanel } from './components/AccountPanel'
import { useAccount } from './components/hook/useAccount'

function App() {
  const accountState = useAccount()
  const { theme, setTheme } = useTheme()
  const [location, setLocation] = useState(() => ({
    pathname: window.location.pathname,
    search: window.location.search,
  }))

  useEffect(() => {
    const handlePopState = () => {
      setLocation({
        pathname: window.location.pathname,
        search: window.location.search,
      })
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const stationId = useMemo(() => new URLSearchParams(location.search).get('id'), [location.search])

  const navigate = useCallback((url: string) => {
    window.history.pushState({}, '', url)
    setLocation({
      pathname: window.location.pathname,
      search: window.location.search,
    })
  }, [])

  const handleOpenStation = useCallback(
    (stationIdToOpen: string) => {
      navigate(`/station-detail.html?id=${encodeURIComponent(stationIdToOpen)}`)
    },
    [navigate],
  )

  const handleBack = useCallback(() => {
    navigate('/')
  }, [navigate])

  const isAccountPage = location.pathname === '/account.html'
  const accountParams = new URLSearchParams(location.search)
  const returnTo = accountParams.get('returnTo')
  const accountReturn = returnTo === '/' || returnTo?.startsWith('/station-detail.html?') ? returnTo : '/'
  const handleOpenAccount = (mode: 'login' | 'register') => {
    const params = new URLSearchParams({ mode, returnTo: isAccountPage ? accountReturn : location.pathname + location.search })
    navigate(`/account.html?${params}`)
  }

  if (isAccountPage && accountParams.get('view') === 'settings') {
    return <SettingsPage key={accountState.isLoading ? 'loading' : 'ready'} accountState={accountState}
      theme={theme} onThemeChange={setTheme} onBack={handleBack} onSignIn={() => handleOpenAccount('login')} />
  }

  if (isAccountPage) {
    return <AccountPage accountState={accountState} mode={accountParams.get('mode') === 'register' ? 'register' : 'login'}
      onModeChange={handleOpenAccount} onBack={() => navigate(accountReturn)} onOpenStation={handleOpenStation} />
  }

  return (
    <>
      <AccountPanel accountState={accountState} onOpenStation={handleOpenStation} onOpenAccount={handleOpenAccount}
        onOpenSettings={() => navigate('/account.html?view=settings')} />
      {location.pathname.endsWith('/station-detail.html') ? (
        <StationDetailPage stationId={stationId} onBack={handleBack} accountState={accountState} />
      ) : (
        <HomePage onOpenStation={handleOpenStation} accountState={accountState} />
      )}
    </>
  )
}

export default App
