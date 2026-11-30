import type { FuelPriceField, Station } from './types/Stations'
import { formatPrice } from '../utils/stationUtils'
import type { AccountState } from './hook/useAccount'

type StationTableProps = {
  stations: Station[]
  onOpenStation: (stationId: string) => void
  accountState: AccountState
  litres: number | null
  costFuel: FuelPriceField
  cheapestPrice: number | null
}

export function StationTable({ stations, onOpenStation, accountState, litres, costFuel, cheapestPrice }: StationTableProps) {
  return (
    <section className="data-panel">
      <div className="table-responsive">
        <table className="station-table">
          <thead>
            <tr>
              <th scope="col">Estación</th>
              <th scope="col">Municipio</th>
              <th scope="col">Dirección</th>
              <th scope="col" className="price-col">
                Gasolina 95
              </th>
              <th scope="col" className="price-col">
                Gasóleo A
              </th>
              <th scope="col">Horario</th>
              {litres !== null && <th scope="col">Coste estimado</th>}
            </tr>
          </thead>
          <tbody>
            {stations.length > 0 ? (
              stations.map((station) => (
                <StationRow key={station.id || `${station.brand}-${station.address}`} station={station} onOpen={onOpenStation} accountState={accountState}
                  litres={litres} costFuel={costFuel} cheapestPrice={cheapestPrice} />
              ))
            ) : (
              <tr>
                <td className="empty-cell text-center" colSpan={litres === null ? 6 : 7}>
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

function StationRow({ station, onOpen, accountState, litres, costFuel, cheapestPrice }: { station: Station; onOpen: (stationId: string) => void; accountState: AccountState; litres: number | null; costFuel: FuelPriceField; cheapestPrice: number | null }) {
  const stationId = station.id || ''
  const isFavorite = accountState.favoriteIds.includes(stationId)
  const favoriteLabel = `${isFavorite ? 'Quitar de' : 'Añadir a'} favoritos: ${station.brand || 'estación'} (${stationId})`

  return (
    <tr className="station-row" onClick={() => stationId && onOpen(stationId)}>
      <td className="station-identity">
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
        {stationId ? <button type="button" className="station-brand station-link" onClick={(event) => { event.stopPropagation(); onOpen(stationId) }}>{station.brand || 'Sin rótulo'} <span aria-hidden="true">↗</span></button> : <span className="station-brand">{station.brand || 'Sin rótulo'}</span>}
        <span className="station-id">ID {station.id || '-'}</span>
      </td>
      <td data-label="Municipio">{station.municipality || '-'}</td>
      <td data-label="Dirección">{station.address || '-'}</td>
      <td data-label="Gasolina 95">{formatPriceBadge(station.gasoline95E5)}</td>
      <td data-label="Gasóleo A">{formatPriceBadge(station.dieselA)}</td>
      <td data-label="Horario">{station.schedule || '-'}</td>
      {litres !== null && <td data-label="Coste estimado"><RefuelCost price={station[costFuel]} litres={litres} cheapestPrice={cheapestPrice} /></td>}
    </tr>
  )
}

function RefuelCost({ price, litres, cheapestPrice }: { price?: number; litres: number; cheapestPrice: number | null }) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || cheapestPrice === null) return <>-</>
  const currency = (value: number) => value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })
  const difference = Math.max(0, (price - cheapestPrice) * litres)
  return <><strong>{currency(price * litres)}</strong><br /><small>{difference < 0.005 ? 'Más barata' : `+${currency(difference)} frente a la más barata`}</small></>
}

function formatPriceBadge(price?: number) {
  const formattedPrice = formatPrice(price)

  if (!formattedPrice) {
    return <span className="empty-cell">-</span>
  }

  return <span className="price-badge">{formattedPrice}</span>
}
