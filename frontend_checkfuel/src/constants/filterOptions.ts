import type { ScopeFilter, SortField } from '../components/types/Stations'

export const PAGE_SIZE = 20
export const NEARBY_STATIONS_LIMIT = 20

export const BRAND_OPTIONS = [
  { value: '', label: 'Todas las marcas' },
  { value: 'Repsol', label: 'Repsol' },
  { value: 'Moeve', label: 'Moeve' },
  { value: 'BP', label: 'BP' },
  { value: 'Galp', label: 'Galp' },
  { value: 'Otros', label: 'Otros' },
]

export const SCOPE_OPTIONS: Array<{ value: ScopeFilter; label: string }> = [
  { value: 'nearby', label: 'Gasolineras cercanas' },
  { value: 'all', label: 'Mostrar todas' },
]

export const SORT_OPTIONS: Array<{ value: SortField; label: string }> = [
  { value: 'none', label: 'Orden original' },
  { value: 'gasoline95E5', label: 'Gasolina 95 mas barata' },
  { value: 'dieselA', label: 'Gasoleo A mas barato' },
]

export const MAIN_BRAND_FILTERS = {
  repsol: ['repsol'],
  moeve: ['moeve', 'cepsa'],
  bp: ['bp'],
  galp: ['galp'],
}
