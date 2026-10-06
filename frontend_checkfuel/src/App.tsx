import './App.css'
import { useCallback, useEffect, useMemo, useState } from 'react'
import HomePage from './HomePage'
import { StationDetailPage } from './components/StationDetailPage'

function App() {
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

  if (location.pathname.endsWith('/station-detail.html')) {
    return <StationDetailPage stationId={stationId} onBack={handleBack} />
  }

  return <HomePage onOpenStation={handleOpenStation} />
}

export default App
