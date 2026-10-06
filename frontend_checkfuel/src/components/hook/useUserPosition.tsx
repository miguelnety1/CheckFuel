import { useEffect, useState } from 'react'
import type { ScopeFilter, UserPosition } from '../types/Stations'

export function useUserPosition(onScopeFallback: (scope: ScopeFilter) => void) {
  const [userPosition, setUserPosition] = useState<UserPosition | null>(null)

  useEffect(() => {
    if (!navigator.geolocation) {
      onScopeFallback('all')
      return
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (Number.isFinite(coords.latitude) && Number.isFinite(coords.longitude)) {
          setUserPosition({
            latitude: coords.latitude,
            longitude: coords.longitude,
          })
        }
      },
      () => onScopeFallback('all'),
      {
        enableHighAccuracy: true,
        maximumAge: 60000,
        timeout: 10000,
      },
    )
  }, [onScopeFallback])

  return userPosition
}
