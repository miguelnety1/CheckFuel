import { useEffect, useState } from 'react'
import type { FuelPriceField } from './types/Stations'
import { formatPrice } from '../utils/stationUtils'

type PricePoint = { day: string; gasoline95E5: number | null; dieselA: number | null }

export function PriceHistory({ stationId }: { stationId: string }) {
  const [points, setPoints] = useState<PricePoint[]>([])
  const [fuel, setFuel] = useState<FuelPriceField>('gasoline95E5')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/v1/stations/${encodeURIComponent(stationId)}/price-history`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Error de carga')
        return response.json() as Promise<PricePoint[]>
      })
      .then(setPoints)
      .catch(() => { if (!controller.signal.aborted) setError(true) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [stationId])

  const available = points.filter((point) => typeof point[fuel] === 'number')
  const prices = available.map((point) => point[fuel] as number)
  const minimum = Math.min(...prices)
  const maximum = Math.max(...prices)
  const start = points.length ? Date.parse(`${points[points.length - 1].day}T00:00:00Z`) - 29 * 86400000 : 0
  const coordinates = (point: PricePoint) => {
    const x = 40 + (Date.parse(`${point.day}T00:00:00Z`) - start) / 86400000 * 300 / 29
    const y = maximum === minimum ? 80 : 140 - ((point[fuel] as number) - minimum) / (maximum - minimum) * 120
    return { x, y }
  }

  return (
    <section className="detail-section price-history">
      <p className="eyebrow">Histórico de precios</p>
      <h2>Evolución del precio</h2>
      <p>Última muestra de cada día UTC durante los 30 días más recientes. El histórico comienza cuando la aplicación recopila datos.</p>
      <label>Combustible{' '}
        <select value={fuel} onChange={(event) => setFuel(event.target.value as FuelPriceField)}>
          <option value="gasoline95E5">Gasolina 95</option>
          <option value="dieselA">Gasóleo A</option>
        </select>
      </label>
      {loading ? <p>Cargando histórico...</p> : error ? <p role="alert">No se pudo cargar el histórico.</p> : available.length === 0 ? <p>Aún no hay datos para este combustible.</p> : (
        <>
          <svg className="price-chart" viewBox="0 0 380 170" role="img" aria-label="Gráfico de precios por día; los valores están en la tabla siguiente">
            {available.map((point, index) => {
              const current = coordinates(point)
              const previous = available[index - 1]
              const prior = previous && coordinates(previous)
              return <g key={point.day}>
                {prior && Math.abs(current.x - prior.x - 300 / 29) < 0.01 && <line x1={prior.x} y1={prior.y} x2={current.x} y2={current.y} stroke="currentColor" strokeWidth="2" />}
                <circle cx={current.x} cy={current.y} r="3" fill="currentColor" />
              </g>
            })}
          </svg>
          <p>Consulta las fechas y los precios exactos en la tabla.</p>
          <table className="price-history-table">
            <thead><tr><th scope="col">Fecha (UTC)</th><th scope="col">Precio por litro</th></tr></thead>
            <tbody>{points.map((point) => <tr key={point.day}><td>{point.day}</td><td>{formatPrice(point[fuel]) ?? 'Sin dato'}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </section>
  )
}
