import { useCallback, useEffect, useState } from 'react'
import type { Station } from '../types/Stations'

export function useStations() {
  const [stations, setStations] = useState<Station[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
    } catch {
      setStations([])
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
    reload: loadStations,
  }
}

export function useStation(stationId: string | null) {
  const [station, setStation] = useState<Station | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
    isLoading,
    error: stationId ? error : 'No se ha indicado ningun ID de estacion.',
  }
}
