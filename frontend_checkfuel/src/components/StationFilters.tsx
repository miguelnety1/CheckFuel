import { useRef, useState } from 'react'
import { BRAND_OPTIONS, SCOPE_OPTIONS, SORT_OPTIONS } from '../constants/filterOptions'
import type { ScopeFilter, SortField, Station } from './types/Stations'
import { buildMunicipalityOptions, normalize } from '../utils/stationUtils'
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
  const [municipalitySearch, setMunicipalitySearch] = useState('')
  const municipalityMenuRef = useRef<HTMLDetailsElement>(null)
  const municipalitySearchRef = useRef<HTMLInputElement>(null)
  const municipalityOptions = buildMunicipalityOptions(stations).filter((option) =>
    !option.value || normalize(option.label).includes(normalize(municipalitySearch)))

  return (
    <section className="toolbar" aria-label="Filtros">
      <SearchBar value={query} onChange={onQueryChange} />
      <details
        className="municipality-filter"
        ref={municipalityMenuRef}
        onToggle={(event) => {
          if (event.currentTarget.open) municipalitySearchRef.current?.focus()
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.currentTarget.open = false
            event.currentTarget.querySelector('summary')?.focus()
          }
        }}
      >
        <summary className="filter-select">{municipalityFilter || 'Todos los municipios'}</summary>
        <div className="municipality-menu">
          <input
            ref={municipalitySearchRef}
            className="filter-select"
            type="search"
            aria-label="Buscar municipio"
            placeholder="Buscar municipio"
            value={municipalitySearch}
            onChange={(event) => setMunicipalitySearch(event.target.value)}
          />
          <div className="municipality-options">
            {municipalityOptions.map((option) => (
              <button
                key={option.value || option.label}
                type="button"
                aria-pressed={option.value === municipalityFilter}
                onClick={() => {
                  onMunicipalityFilterChange(option.value)
                  setMunicipalitySearch('')
                  if (municipalityMenuRef.current) municipalityMenuRef.current.open = false
                  municipalityMenuRef.current?.querySelector('summary')?.focus()
                }}
              >
                {option.label}
              </button>
            ))}
            {municipalityOptions.length === 1 && municipalitySearch && <p>No hay municipios que coincidan.</p>}
          </div>
        </div>
      </details>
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
