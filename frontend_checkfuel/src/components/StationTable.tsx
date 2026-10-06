import type { Station } from './types/Stations'
import { formatPrice } from '../utils/stationUtils'

type StationTableProps = {
  stations: Station[]
  onOpenStation: (stationId: string) => void
}

export function StationTable({ stations, onOpenStation }: StationTableProps) {
  return (
    <section className="data-panel">
      <div className="table-responsive">
        <table className="station-table">
          <thead>
            <tr>
              <th scope="col">Rotulo</th>
              <th scope="col">Municipio</th>
              <th scope="col">Direccion</th>
              <th scope="col" className="price-col">
                Gasolina 95
              </th>
              <th scope="col" className="price-col">
                Gasoleo A
              </th>
              <th scope="col">Horario</th>
            </tr>
          </thead>
          <tbody>
            {stations.length > 0 ? (
              stations.map((station) => (
                <StationRow key={station.id || `${station.brand}-${station.address}`} station={station} onOpen={onOpenStation} />
              ))
            ) : (
              <tr>
                <td className="empty-cell text-center" colSpan={6}>
                  Sin resultados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function StationRow({ station, onOpen }: { station: Station; onOpen: (stationId: string) => void }) {
  const stationId = station.id || ''

  return (
    <tr className="station-row" onClick={() => stationId && onOpen(stationId)}>
      <td>
        <span className="station-brand">{station.brand || 'Sin rotulo'}</span>
        <span className="station-id">ID {station.id || '-'}</span>
      </td>
      <td>{station.municipality || '-'}</td>
      <td>{station.address || '-'}</td>
      <td>{formatPriceBadge(station.gasoline95E5)}</td>
      <td>{formatPriceBadge(station.dieselA)}</td>
      <td>{station.schedule || '-'}</td>
    </tr>
  )
}

function formatPriceBadge(price?: number) {
  const formattedPrice = formatPrice(price)

  if (!formattedPrice) {
    return <span className="empty-cell">-</span>
  }

  return <span className="price-badge">{formattedPrice}</span>
}
