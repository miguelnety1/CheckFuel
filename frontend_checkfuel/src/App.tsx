import './App.css'
import { useCallback, useEffect, useMemo, useState } from 'react'
import HomePage from './HomePage'
import { StationDetailPage } from './components/StationDetailPage'
import { AccountPanel } from './components/AccountPanel'
import { useAccount } from './components/hook/useAccount'

function App() {
  const accountState = useAccount()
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

  return (
    <>
      <AccountPanel accountState={accountState} onOpenStation={handleOpenStation} />
      {location.pathname.endsWith('/station-detail.html') ? (
        <StationDetailPage stationId={stationId} onBack={handleBack} accountState={accountState} />
      ) : (
        <HomePage onOpenStation={handleOpenStation} />
      )}
    </>
  )
}

export default App
