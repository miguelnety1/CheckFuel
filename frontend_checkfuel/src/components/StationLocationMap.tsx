import { useEffect, useRef } from 'react'
import type { Station } from './types/Stations'
import { escapeHtml, hasCoordinates } from '../utils/stationUtils'
import { StatusPanel } from './StatusPanel'

export function StationLocationMap({ station }: { station: Station }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null)
  const latitude = Number(station.latitude)
  const longitude = Number(station.longitude)
  const hasLocation = hasCoordinates(station)
  const label = station.brand || 'Gasolinera'
  const address = station.address || ''

  useEffect(() => {
    if (!mapElementRef.current || !window.L || !hasLocation) return

    const leaflet = window.L
    const map = leaflet.map(mapElementRef.current).setView([latitude, longitude], 17)
    leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)
    leaflet.marker([latitude, longitude]).addTo(map)
      .bindPopup(`<strong>${escapeHtml(label)}</strong><br>${escapeHtml(address)}`)

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(mapElementRef.current)

    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [address, hasLocation, label, latitude, longitude])

  if (!hasLocation) return <StatusPanel message="La ubicación de esta estación no está disponible." />
  if (!window.L) return <StatusPanel message="No se pudo cargar el mapa. Puedes consultar la ubicación en Google Maps." isError />

  return <div className="station-location-map" ref={mapElementRef} aria-label={`Ubicación de ${label}`} />
}
