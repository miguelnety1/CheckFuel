export type Station = {
  id?: string
  postalCode?: string
  address?: string
  schedule?: string
  latitude?: string | number
  longitude?: string | number
  locality?: string
  municipality?: string
  province?: string
  brand?: string
  gasoline95E5?: number
  dieselA?: number
}

export type FuelPriceField = 'gasoline95E5' | 'dieselA'
export type SortField = 'none' | FuelPriceField
export type ScopeFilter = 'nearby' | 'all'

export type StationWithDistance = Station & {
  distanceFromUser: number | null
}

export type UserPosition = {
  latitude: number
  longitude: number
}
