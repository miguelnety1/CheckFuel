import './App.css'
import { useCallback, useEffect, useMemo, useState } from 'react'
import HomePage from './HomePage'
import AccountPage from './AccountPage'
import SettingsPage from './SettingsPage'
import { useTheme } from './components/hook/useTheme'
import { StationDetailPage } from './components/StationDetailPage'
import { AccountPanel } from './components/AccountPanel'
import { useAccount } from './components/hook/useAccount'
import AdminReportsPage from './AdminReportsPage'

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
      const fromHome = window.location.pathname === '/'
      if (fromHome) {
        window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '', window.location.href)
      }
      window.history.pushState({ fromHome }, '', `/station-detail.html?id=${encodeURIComponent(stationIdToOpen)}`)
      setLocation({ pathname: window.location.pathname, search: window.location.search })
      window.scrollTo(0, 0)
    },
    [],
  )

  const handleBack = useCallback(() => {
    if (window.location.pathname.endsWith('/station-detail.html') && window.history.state?.fromHome) {
      window.history.back()
    } else {
      navigate('/')
    }
  }, [navigate])

  const isAccountPage = location.pathname === '/account.html'
  const accountParams = new URLSearchParams(location.search)
  const returnTo = accountParams.get('returnTo')
  const accountReturn = returnTo === '/' || returnTo?.startsWith('/?') || returnTo?.startsWith('/station-detail.html?') ? returnTo : '/'
  const handleOpenAccount = (mode: 'login' | 'register') => {
    const params = new URLSearchParams({ mode, returnTo: isAccountPage ? accountReturn : window.location.pathname + window.location.search })
    navigate(`/account.html?${params}`)
  }

  if (isAccountPage && accountParams.get('view') === 'settings') {
    return <SettingsPage key={accountState.isLoading ? 'loading' : 'ready'} accountState={accountState}
      theme={theme} onThemeChange={setTheme} onBack={handleBack} onSignIn={() => handleOpenAccount('login')} />
  }

  if (isAccountPage && accountParams.get('view') === 'reports') {
    return <AdminReportsPage accountState={accountState} onBack={handleBack} onOpenStation={handleOpenStation} />
  }

  if (isAccountPage) {
    return <AccountPage accountState={accountState} mode={accountParams.get('mode') === 'register' ? 'register' : 'login'}
      onModeChange={handleOpenAccount} onBack={() => navigate(accountReturn)} onOpenStation={handleOpenStation} />
  }

  return (
    <>
      <AccountPanel accountState={accountState} onOpenStation={handleOpenStation} onOpenAccount={handleOpenAccount}
        onOpenSettings={() => navigate('/account.html?view=settings')} onOpenReports={() => navigate('/account.html?view=reports')} />
      {location.pathname.endsWith('/station-detail.html') ? (
        <StationDetailPage stationId={stationId} onBack={handleBack} accountState={accountState} />
      ) : (
        <HomePage key={location.search} search={location.search} onOpenStation={handleOpenStation} accountState={accountState} />
      )}
    </>
  )
}

export default App
