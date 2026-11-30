import type { Station } from './types/Stations'
import { formatBestPrice } from '../utils/stationUtils'

type SummaryGridProps = {
  stations: Station[]
}

export function SummaryGrid({ stations }: SummaryGridProps) {
  return (
    <section className="summary-grid" aria-label="Resumen">
      <Metric label="Estaciones" value={String(stations.length)} />
      <Metric label="Mejor precio · Gasolina 95" value={formatBestPrice(stations, 'gasoline95E5')} />
      <Metric label="Mejor precio · Gasóleo A" value={formatBestPrice(stations, 'dieselA')} />
    </section>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="metric">
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
    </article>
  )
}
