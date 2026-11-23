import type { Station } from './types/Stations'
import { formatPrice } from '../utils/stationUtils'
import type { AccountState } from './hook/useAccount'

type StationTableProps = {
  stations: Station[]
  onOpenStation: (stationId: string) => void
  accountState: AccountState
}

export function StationTable({ stations, onOpenStation, accountState }: StationTableProps) {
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
                <StationRow key={station.id || `${station.brand}-${station.address}`} station={station} onOpen={onOpenStation} accountState={accountState} />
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

function StationRow({ station, onOpen, accountState }: { station: Station; onOpen: (stationId: string) => void; accountState: AccountState }) {
  const stationId = station.id || ''
  const isFavorite = accountState.favoriteIds.includes(stationId)
  const favoriteLabel = `${isFavorite ? 'Quitar de' : 'Añadir a'} favoritos: ${station.brand || 'estación'} (${stationId})`

  return (
    <tr className="station-row" onClick={() => stationId && onOpen(stationId)}>
      <td>
        {accountState.account && stationId && (
          <button
            type="button"
            className="button favorite-toggle"
            aria-label={favoriteLabel}
            aria-pressed={isFavorite}
            title={favoriteLabel}
            disabled={accountState.isBusy || accountState.isLoading}
            onClick={(event) => {
              event.stopPropagation()
              void accountState.toggleFavorite(stationId)
            }}
          >
            <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
          </button>
        )}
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
