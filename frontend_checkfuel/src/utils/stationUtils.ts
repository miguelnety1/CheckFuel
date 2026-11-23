import { MAIN_BRAND_FILTERS } from '../constants/filterOptions'
import type { FuelPriceField, Station, UserPosition } from '../components/types/Stations'

export function buildMunicipalityOptions(stations: Station[]) {
  const municipalities = [...new Set(stations.map((station) => station.municipality).filter(isStringValue))]
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map((municipality) => ({
      value: municipality,
      label: municipality,
    }))

  return [{ value: '', label: 'Todos los municipios' }, ...municipalities]
}

export function calculateDistanceFromUser(station: Station, userPosition: UserPosition | null) {
  if (!userPosition || !hasCoordinates(station)) {
    return null
  }

  return calculateDistanceInMeters(
    userPosition.latitude,
    userPosition.longitude,
    Number(station.latitude),
    Number(station.longitude),
  )
}

export function hasCoordinates(station: Station) {
  if (station.latitude == null || station.longitude == null
    || String(station.latitude).trim() === '' || String(station.longitude).trim() === '') return false

  const latitude = Number(station.latitude)
  const longitude = Number(station.longitude)
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
}

export function getBrandFilterKey(brand?: string) {
  const normalizedBrand = normalize(brand)

  for (const [brandKey, aliases] of Object.entries(MAIN_BRAND_FILTERS)) {
    if (aliases.some((alias) => matchesBrandAlias(normalizedBrand, alias))) {
      return brandKey
    }
  }

  return 'otros'
}

export function stationMatchesSearch(station: Station, search: string) {
  if (!search) {
    return true
  }

  const searchable = normalize(
    [station.brand, station.municipality, station.locality, station.address, station.postalCode]
      .filter(Boolean)
      .join(' '),
  )

  return searchable.includes(search)
}

export function comparePrices(a?: number, b?: number) {
  const left = typeof a === 'number' ? a : Number.POSITIVE_INFINITY
  const right = typeof b === 'number' ? b : Number.POSITIVE_INFINITY
  return left - right
}

export function formatBestPrice(stations: Station[], field: FuelPriceField) {
  const prices = stations.map((station) => station[field]).filter((price) => typeof price === 'number')

  if (prices.length === 0) {
    return '-'
  }

  return formatPrice(Math.min(...prices)) || '-'
}

export function formatPrice(price?: number | null) {
  if (typeof price !== 'number') {
    return null
  }

  return `${price.toLocaleString('es-ES', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} EUR`
}

export function formatValue(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  return String(value)
}

export function normalize(value: unknown) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function escapeHtml(value: unknown) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function calculateDistanceInMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const metersPerDegree = 111320
  const averageLatitude = toRadians((lat1 + lat2) / 2)
  const y = (lat2 - lat1) * metersPerDegree
  const x = (lng2 - lng1) * metersPerDegree * Math.cos(averageLatitude)

  return Math.sqrt(x ** 2 + y ** 2)
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

function matchesBrandAlias(normalizedBrand: string, alias: string) {
  const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|\\s)${escapedAlias}(\\s|$)`, 'i').test(normalizedBrand)
}

function isStringValue(value: string | undefined): value is string {
  return Boolean(value)
}
