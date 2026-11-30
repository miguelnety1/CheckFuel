import { useCallback, useEffect, useState } from 'react'
import type { Station } from '../types/Stations'

type Freshness = { fetchedAt: string | null; staleAt: string | null; stale: boolean }

function freshnessFrom(response: Response): Freshness {
  return { fetchedAt: response.headers.get('X-Stations-Fetched-At'), staleAt: response.headers.get('X-Stations-Stale-At'), stale: response.headers.get('X-Stations-Stale') === 'true' }
}

export function useStations() {
  const [stations, setStations] = useState<Station[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [freshness, setFreshness] = useState<Freshness | null>(null)

  const loadStations = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/v1/stations')

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const data = (await response.json()) as Station[]
      setStations(data)
      setFreshness(freshnessFrom(response))
    } catch {
      setStations([])
      setFreshness(null)
      setError('No se pudieron cargar los datos de estaciones.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadStations()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [loadStations])

  return {
    stations,
    isLoading,
    error,
    freshness,
    reload: loadStations,
  }
}

export function useStation(stationId: string | null) {
  const [station, setStation] = useState<Station | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [freshness, setFreshness] = useState<Freshness | null>(null)

  useEffect(() => {
    if (!stationId) {
      return
    }

    let isCurrent = true
    const loadStation = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/v1/stations/${encodeURIComponent(stationId)}`)

        if (response.status === 404) {
          if (isCurrent) {
            setStation(null)
            setError('No se encontro ninguna estacion con ese ID.')
          }
          return
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const data = (await response.json()) as Station
        if (isCurrent) {
          setStation(data)
          setFreshness(freshnessFrom(response))
        }
      } catch {
        if (isCurrent) {
          setStation(null)
          setError('No se pudo cargar el detalle de la estacion.')
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false)
        }
      }
    }

    const timeoutId = window.setTimeout(() => {
      void loadStation()
    }, 0)

    return () => {
      isCurrent = false
      window.clearTimeout(timeoutId)
    }
  }, [stationId])

  return {
    station,
    freshness,
    isLoading,
    error: stationId ? error : 'No se ha indicado ningun ID de estacion.',
  }
}
