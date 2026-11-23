import { useCallback, useMemo, useState } from 'react'
import { NEARBY_STATIONS_LIMIT, PAGE_SIZE } from './constants/filterOptions'
import { Pagination } from './components/Pagination'
import { StationFilters } from './components/StationFilters'
import { StationMap } from './components/StationMap'
import { StationTable } from './components/StationTable'
import { StatusPanel } from './components/StatusPanel'
import { SummaryGrid } from './components/SummaryGrid'
import { useStations } from './components/hook/Station_api'
import type { AccountState } from './components/hook/useAccount'
import { useUserPosition } from './components/hook/useUserPosition'
import type { ScopeFilter, SortField, StationWithDistance } from './components/types/Stations'
import {
  calculateDistanceFromUser,
  comparePrices,
  getBrandFilterKey,
  normalize,
  stationMatchesSearch,
} from './utils/stationUtils'

type HomePageProps = {
  onOpenStation: (stationId: string) => void
  accountState: AccountState
}

export default function HomePage({ onOpenStation, accountState }: HomePageProps) {
  const favoriteIds = useMemo(() => new Set(accountState.favoriteIds), [accountState.favoriteIds])
  const { stations, isLoading, error, reload } = useStations()
  const [query, setQuery] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [municipalityFilter, setMunicipalityFilter] = useState('')
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('nearby')
  const [fuelSort, setFuelSort] = useState<SortField>('none')
  const [currentPage, setCurrentPage] = useState(1)

  const setScopeFallback = useCallback((scope: ScopeFilter) => setScopeFilter(scope), [])
  const userPosition = useUserPosition(setScopeFallback)

  const filteredStations = useMemo(() => {
    const search = normalize(query)
    let filtered: StationWithDistance[] = stations
      .map((station) => ({
        ...station,
        distanceFromUser: calculateDistanceFromUser(station, userPosition),
      }))
      .filter((station) => {
        const matchesMunicipality = !municipalityFilter || station.municipality === municipalityFilter
        const matchesBrand = !brandFilter || getBrandFilterKey(station.brand) === normalize(brandFilter)

        return stationMatchesSearch(station, search) && matchesMunicipality && matchesBrand
      })

    if (scopeFilter === 'nearby' && userPosition) {
      const nearbyStations = filtered
        .filter((station) => Number.isFinite(station.distanceFromUser))
        .sort((a, b) => Number(a.distanceFromUser) - Number(b.distanceFromUser))
        .slice(0, NEARBY_STATIONS_LIMIT)
      const nearbyIds = new Set(nearbyStations.map((station) => station.id))
      filtered = [
        ...nearbyStations,
        ...filtered.filter((station) => station.id && favoriteIds.has(station.id) && !nearbyIds.has(station.id)),
      ].sort((first, second) => Number(first.distanceFromUser) - Number(second.distanceFromUser))
    }

    if (fuelSort !== 'none') {
      filtered = [...filtered].sort((a, b) => comparePrices(a[fuelSort], b[fuelSort]))
    }

    return filtered.sort((first, second) =>
      Number(Boolean(second.id && favoriteIds.has(second.id))) - Number(Boolean(first.id && favoriteIds.has(first.id))))
  }, [brandFilter, favoriteIds, fuelSort, municipalityFilter, query, scopeFilter, stations, userPosition])

  const totalPages = Math.max(1, Math.ceil(filteredStations.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const pageStations = filteredStations.slice((safeCurrentPage - 1) * PAGE_SIZE, safeCurrentPage * PAGE_SIZE)

  const updateFilter = useCallback(<T,>(setter: (value: T) => void, value: T) => {
    setter(value)
    setCurrentPage(1)
  }, [])

  const resetFilters = () => {
    setQuery('')
    setBrandFilter('')
    setMunicipalityFilter('')
    setScopeFilter(userPosition ? 'nearby' : 'all')
    setFuelSort('none')
    setCurrentPage(1)
  }

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Espana</p>
          <h1>CheckFuel</h1>
        </div>
        <button className="button button-dark icon-action" type="button" onClick={reload} disabled={isLoading}>
          <span aria-hidden="true">Reload</span>
          <span>{isLoading ? 'Cargando' : 'Recargar'}</span>
        </button>
      </section>

      <SummaryGrid stations={filteredStations} />

      <StationFilters
        stations={stations}
        query={query}
        brandFilter={brandFilter}
        municipalityFilter={municipalityFilter}
        scopeFilter={scopeFilter}
        fuelSort={fuelSort}
        onQueryChange={(value) => updateFilter(setQuery, value)}
        onBrandFilterChange={(value) => updateFilter(setBrandFilter, value)}
        onMunicipalityFilterChange={(value) => updateFilter(setMunicipalityFilter, value)}
        onScopeFilterChange={(value) => updateFilter(setScopeFilter, value)}
        onFuelSortChange={(value) => updateFilter(setFuelSort, value)}
      />

      <div className="map-actions" aria-label="Acciones de filtros">
        <button className="button button-outline" type="button" onClick={resetFilters}>Restablecer filtros</button>
        <button className="button button-outline" type="button" aria-pressed={scopeFilter === 'all'}
          onClick={() => updateFilter(setScopeFilter, 'all')}>Mostrar todas las estaciones</button>
      </div>

      {(isLoading || error) && <StatusPanel message={error || 'Cargando estaciones...'} isError={Boolean(error)} />}

      <section className="results-layout">
        <div className="stations-column">
          <StationTable stations={pageStations} onOpenStation={onOpenStation} accountState={accountState} />
          <Pagination
            currentPage={safeCurrentPage}
            pageSize={PAGE_SIZE}
            totalItems={filteredStations.length}
            onPageChange={setCurrentPage}
          />
        </div>

        <StationMap stations={filteredStations} userPosition={userPosition} onOpenStation={onOpenStation} />
      </section>
    </main>
  )
}
