import { BRAND_OPTIONS, SCOPE_OPTIONS, SORT_OPTIONS } from '../constants/filterOptions'
import type { ScopeFilter, SortField, Station } from './types/Stations'
import { buildMunicipalityOptions } from '../utils/stationUtils'
import { Filter } from './Filter'
import { SearchBar } from './SearchBar'

type StationFiltersProps = {
  stations: Station[]
  query: string
  brandFilter: string
  municipalityFilter: string
  scopeFilter: ScopeFilter
  fuelSort: SortField
  onQueryChange: (value: string) => void
  onBrandFilterChange: (value: string) => void
  onMunicipalityFilterChange: (value: string) => void
  onScopeFilterChange: (value: ScopeFilter) => void
  onFuelSortChange: (value: SortField) => void
}

export function StationFilters({
  stations,
  query,
  brandFilter,
  municipalityFilter,
  scopeFilter,
  fuelSort,
  onQueryChange,
  onBrandFilterChange,
  onMunicipalityFilterChange,
  onScopeFilterChange,
  onFuelSortChange,
}: StationFiltersProps) {
  return (
    <section className="toolbar" aria-label="Filtros">
      <SearchBar value={query} onChange={onQueryChange} />
      <Filter
        label="Municipio"
        value={municipalityFilter}
        options={buildMunicipalityOptions(stations)}
        onChange={onMunicipalityFilterChange}
      />
      <Filter label="Marca" value={brandFilter} options={BRAND_OPTIONS} onChange={onBrandFilterChange} />
      <Filter
        label="Alcance"
        value={scopeFilter}
        options={SCOPE_OPTIONS}
        onChange={(value) => onScopeFilterChange(value as ScopeFilter)}
      />
      <Filter
        label="Ordenar por precio"
        value={fuelSort}
        options={SORT_OPTIONS}
        onChange={(value) => onFuelSortChange(value as SortField)}
      />
    </section>
  )
}
