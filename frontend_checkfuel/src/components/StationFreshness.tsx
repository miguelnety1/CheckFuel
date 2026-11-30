import { useEffect, useState } from 'react'

export function StationFreshness({ freshness }: { freshness: { fetchedAt: string | null; staleAt: string | null; stale: boolean } | null }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  if (!freshness?.fetchedAt) return null
  const timestamp = new Date(freshness.fetchedAt)
  if (Number.isNaN(timestamp.getTime())) return null
  const staleAt = freshness.staleAt ? Date.parse(freshness.staleAt) : NaN
  const stale = freshness.stale || (Number.isFinite(staleAt) && now >= staleAt)
  return <p role={stale ? 'status' : undefined}>
    Datos obtenidos: {timestamp.toLocaleString('es-ES')}.{stale && ' Los datos pueden estar desactualizados.'}
  </p>
}
