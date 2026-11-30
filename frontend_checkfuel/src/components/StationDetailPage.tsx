import { useStation } from './hook/Station_api'
import type { Station } from './types/Stations'
import { formatPrice, formatValue, hasCoordinates } from '../utils/stationUtils'
import { StatusPanel } from './StatusPanel'
import { StationLocationMap } from './StationLocationMap'
import type { AccountState } from './hook/useAccount'
import { ReportForm } from './ReportForm'
import { PriceHistory } from './PriceHistory'
import { StationFreshness } from './StationFreshness'

type StationDetailPageProps = {
  stationId: string | null
  onBack: () => void
  accountState: AccountState
}

export function StationDetailPage({ stationId, onBack, accountState }: StationDetailPageProps) {
  const { station, isLoading, error, freshness } = useStation(stationId)

  const title = station?.brand || (error ? getErrorTitle(error) : 'Cargando...')
  const favoriteStationId = station?.id

  return (
    <main className="app-shell station-detail-page">
      <nav className="station-detail-nav" aria-label="Navegación">
        <button className="button button-outline icon-action station-detail-back" type="button" onClick={onBack}>
          <span aria-hidden="true">&lt;</span>
          <span>Volver a estaciones</span>
        </button>
      </nav>
      <section className="station-detail-header">
        <div>
          <p className="eyebrow">Detalle de la estación</p>
          <h1>{title}</h1>
          {station && <p className="station-detail-address">{[station.address, station.municipality].filter(Boolean).join(' · ') || 'Dirección no disponible'}</p>}
        </div>
        {station && accountState.account && favoriteStationId && (
          <button className="button button-outline" type="button" disabled={accountState.isBusy}
            aria-pressed={accountState.favoriteIds.includes(favoriteStationId)}
            onClick={() => void accountState.toggleFavorite(favoriteStationId)}>
            {accountState.favoriteIds.includes(favoriteStationId) ? '★ Quitar de favoritos' : '☆ Guardar en favoritos'}
          </button>
        )}
      </section>

      {(isLoading || error) && <StatusPanel message={error || 'Cargando estacion...'} isError={Boolean(error)} />}
      {station && <StationFreshness freshness={freshness} />}

      {station && (
        <>
          {!accountState.account && <p className="station-detail-hint">Inicia sesión para guardar esta estación en tus favoritos.</p>}
          <div className="station-detail-layout">
            <DetailGrid station={station} />
            <section className="station-detail-location" aria-label="Ubicación de la estación">
              <div className="section-heading"><div><p className="eyebrow">Encuentra tu ruta</p><h2>Ubicación</h2></div></div>
              <MapActions station={station} />
              <StationLocationMap station={station} />
            </section>
          </div>
          {station.id && <PriceHistory stationId={station.id} />}
          {accountState.account && station.id && <ReportForm stationId={station.id} />}
        </>
      )}
    </main>
  )
}

function DetailGrid({ station }: { station: Station }) {
  const sections: Array<{ title: string; fields: Array<[string, unknown]> }> = [
    { title: 'Precios', fields: [
      ['Gasolina 95 E5', formatPrice(station.gasoline95E5)],
      ['Gasóleo A', formatPrice(station.dieselA)],
    ] },
    { title: 'Localización', fields: [
      ['Provincia', station.province],
      ['Localidad', station.locality],
      ['Código postal', station.postalCode],
      ['Dirección', station.address],
      ['Municipio', station.municipality],
    ] },
    { title: 'Horarios', fields: [
      ['Horario', station.schedule],
    ] },
    { title: 'Estación', fields: [
      ['Rótulo', station.brand],
      ['ID EESS', station.id],
    ] },
  ]

  return (
    <div className="detail-sections">
      {sections.map(({ title, fields }) => (
        <section className={`detail-section${title === 'Precios' ? ' detail-prices' : ''}`} key={title}>
          <h2>{title}</h2>
          <div className="detail-grid">
            {fields.map(([label, value]) => (
              <article className="detail-item" key={label}>
                <span className="detail-label">{label}</span>
                <p className="detail-value">{formatValue(value)}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function MapActions({ station }: { station: Station }) {
  if (!hasCoordinates(station)) {
    return null
  }

  const coordinates = `${station.latitude},${station.longitude}`
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`

  return (
    <section className="map-actions" aria-label="Acciones de mapa">
      <a className="button button-outline icon-action" href={mapUrl} target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">↗</span>
        <span>Ver en Google Maps</span>
      </a>
    </section>
  )
}

function getErrorTitle(error: string) {
  if (error.includes('ID')) {
    return 'Estacion no indicada'
  }

  if (error.includes('encontro')) {
    return 'Estacion no encontrada'
  }

  return 'Error de carga'
}
