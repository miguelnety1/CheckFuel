import { useStation } from './hook/Station_api'
import type { Station } from './types/Stations'
import { formatPrice, formatValue, hasCoordinates } from '../utils/stationUtils'
import { StatusPanel } from './StatusPanel'
import { StationLocationMap } from './StationLocationMap'
import type { AccountState } from './hook/useAccount'

type StationDetailPageProps = {
  stationId: string | null
  onBack: () => void
  accountState: AccountState
}

export function StationDetailPage({ stationId, onBack, accountState }: StationDetailPageProps) {
  const { station, isLoading, error } = useStation(stationId)

  const title = station?.brand || (error ? getErrorTitle(error) : 'Cargando...')
  const favoriteStationId = station?.id

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Detalle EESS</p>
          <h1>{title}</h1>
        </div>
        <button className="button button-dark icon-action" type="button" onClick={onBack}>
          <span aria-hidden="true">&lt;</span>
          <span>Volver</span>
        </button>
      </section>

      {(isLoading || error) && <StatusPanel message={error || 'Cargando estacion...'} isError={Boolean(error)} />}

      {station && (
        <>
          <div className="map-actions">
            {accountState.account && favoriteStationId ? (
              <button className="button button-outline" disabled={accountState.isBusy}
                onClick={() => void accountState.toggleFavorite(favoriteStationId)}>
                {accountState.favoriteIds.includes(favoriteStationId) ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              </button>
            ) : <p>Inicia sesión para guardar esta estación en tus favoritos.</p>}
          </div>
          <div className="station-detail-layout">
            <DetailGrid station={station} />
            <section className="station-detail-location" aria-label="Ubicación de la estación">
              <MapActions station={station} />
              <StationLocationMap station={station} />
            </section>
          </div>
        </>
      )}
    </main>
  )
}

function DetailGrid({ station }: { station: Station }) {
  const sections: Array<{ title: string; fields: Array<[string, unknown]> }> = [
    { title: 'Estación', fields: [
      ['Rótulo', station.brand],
      ['ID EESS', station.id],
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
    { title: 'Precios', fields: [
      ['Gasolina 95 E5', formatPrice(station.gasoline95E5)],
      ['Gasóleo A', formatPrice(station.dieselA)],
    ] },
  ]

  return (
    <div className="detail-sections">
      {sections.map(({ title, fields }) => (
        <section className="detail-section" key={title}>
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
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coordinates)}`

  return (
    <section className="map-actions" aria-label="Acciones de mapa">
      <a className="button button-outline icon-action" href={mapUrl} target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">Map</span>
        <span>Ver en Google Maps</span>
      </a>
      <a className="button button-dark icon-action" href={directionsUrl} target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">Ruta</span>
        <span>Como llegar</span>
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
