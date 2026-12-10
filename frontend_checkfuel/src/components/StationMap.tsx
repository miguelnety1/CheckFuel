import { useEffect, useMemo, useRef } from 'react'
import type { Station, UserPosition } from './types/Stations'
import { escapeHtml, formatPrice, formatValue, hasCoordinates } from '../utils/stationUtils'

declare global {
  interface Window {
    L?: LeafletApi
  }
}

type LeafletCoordinates = [number, number]

type LeafletMap = {
  addLayer: (layer: LeafletLayerGroup) => void
  invalidateSize: () => void
  fitBounds: (coordinates: LeafletCoordinates[], options: { padding: LeafletCoordinates; maxZoom: number }) => LeafletMap
  remove: () => void
  setView: (coordinates: LeafletCoordinates, zoom: number) => LeafletMap
}

type LeafletMarker = {
  addTo: (map: LeafletMap) => LeafletMarker
  bindPopup: (content: string) => void
  on: (eventName: string, handler: () => void) => void
  setLatLng: (coordinates: LeafletCoordinates) => void
}

type LeafletLayerGroup = {
  addLayer: (marker: LeafletMarker) => void
  clearLayers: () => void
}

type LeafletApi = {
  layerGroup: () => LeafletLayerGroup
  map: (element: HTMLElement) => LeafletMap
  marker: (coordinates: LeafletCoordinates) => LeafletMarker
  markerClusterGroup?: () => LeafletLayerGroup
  tileLayer: (
    urlTemplate: string,
    options: {
      maxZoom: number
      attribution: string
    },
  ) => {
    addTo: (map: LeafletMap) => void
  }
}

type StationMapProps = {
  stations: Station[]
  allStations: Station[]
  municipality: string
  userPosition: UserPosition | null
  onOpenStation: (stationId: string) => void
}

export function StationMap({ stations, allStations, municipality, userPosition, onOpenStation }: StationMapProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const userMarkerRef = useRef<LeafletMarker | null>(null)
  const stationLayerRef = useRef<LeafletLayerGroup | null>(null)
  const fittedMunicipalityRef = useRef('')
  const municipalityCoordinates = useMemo(() => municipality
    ? allStations.filter((station) => station.municipality === municipality && hasCoordinates(station))
      .map((station): LeafletCoordinates => [Number(station.latitude), Number(station.longitude)])
    : [], [allStations, municipality])

  useEffect(() => {
    if (!mapElementRef.current || !window.L || mapRef.current) {
      return
    }

    const leaflet = window.L
    const map = leaflet.map(mapElementRef.current).setView([40.4168, -3.7038], 6)

    leaflet
      .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      })
      .addTo(map)

    stationLayerRef.current = leaflet.markerClusterGroup ? leaflet.markerClusterGroup() : leaflet.layerGroup()
    map.addLayer(stationLayerRef.current)
    mapRef.current = map

    setTimeout(() => map.invalidateSize(), 0)

    return () => {
      map.remove()
      mapRef.current = null
      userMarkerRef.current = null
      stationLayerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !window.L || !userPosition) {
      return
    }

    const coordinates: LeafletCoordinates = [userPosition.latitude, userPosition.longitude]
    if (!municipality) mapRef.current.setView(coordinates, 13)

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng(coordinates)
    } else {
      userMarkerRef.current = window.L.marker(coordinates).addTo(mapRef.current)
    }
  }, [userPosition, municipality])

  useEffect(() => {
    if (!municipality) {
      fittedMunicipalityRef.current = ''
      return
    }
    if (municipalityCoordinates.length === 0) {
      fittedMunicipalityRef.current = ''
      return
    }
    if (!mapRef.current || fittedMunicipalityRef.current === municipality) return
    if (municipalityCoordinates.length === 1) {
      mapRef.current.setView(municipalityCoordinates[0], 13)
    } else {
      mapRef.current.fitBounds(municipalityCoordinates, { padding: [30, 30], maxZoom: 13 })
    }
    fittedMunicipalityRef.current = municipality
  }, [municipality, municipalityCoordinates])

  useEffect(() => {
    const leaflet = window.L
    const stationLayer = stationLayerRef.current

    if (!stationLayer || !leaflet) {
      return
    }

    stationLayer.clearLayers()

    stations.filter(hasCoordinates).forEach((station) => {
      const coordinates: LeafletCoordinates = [Number(station.latitude), Number(station.longitude)]
      const marker = leaflet.marker(coordinates)
      marker.bindPopup(renderStationPopup(station))
      marker.on('click', () => {
        if (station.id) {
          onOpenStation(station.id)
        }
      })
      stationLayer.addLayer(marker)
    })
  }, [onOpenStation, stations])

  return (
    <>
      <div className="map-actions">
        <button className="button button-outline" type="button" disabled={!userPosition}
          onClick={() => {
            if (userPosition) mapRef.current?.setView([userPosition.latitude, userPosition.longitude], 13)
          }}>
          Volver a mi ubicación
        </button>
      </div>
      {municipality && allStations.length > 0 && municipalityCoordinates.length === 0 && (
        <p role="status">No hay coordenadas disponibles para centrar el mapa en este municipio.</p>
      )}
      <div id="map" ref={mapElementRef} aria-label="Mapa de estaciones" />
    </>
  )
}

function renderStationPopup(station: Station) {
  const stationId = encodeURIComponent(station.id || '')

  return `
    <strong>${escapeHtml(station.brand || 'Sin rotulo')}</strong><br>
    ${escapeHtml(station.address || '-')}<br>
    ${escapeHtml(station.municipality || '-')}<br>
    Gasolina 95: ${escapeHtml(formatValue(formatPrice(station.gasoline95E5)))}<br>
    Gasoleo A: ${escapeHtml(formatValue(formatPrice(station.dieselA)))}<br>
    <a href="/station-detail.html?id=${stationId}">Ver detalle</a>
  `
}
