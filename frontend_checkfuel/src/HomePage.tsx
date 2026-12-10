import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NEARBY_STATIONS_LIMIT, PAGE_SIZE } from './constants/filterOptions'
import { Pagination } from './components/Pagination'
import { StationFilters } from './components/StationFilters'
import { StationMap } from './components/StationMap'
import { StationTable } from './components/StationTable'
import { StatusPanel } from './components/StatusPanel'
import { StationFreshness } from './components/StationFreshness'
import { ReportForm } from './components/ReportForm'
import { SummaryGrid } from './components/SummaryGrid'
import { useStations } from './components/hook/Station_api'
import type { AccountState } from './components/hook/useAccount'
import { useUserPosition } from './components/hook/useUserPosition'
import type { FuelPriceField, ScopeFilter, SortField, StationWithDistance } from './components/types/Stations'
import {
  calculateDistanceFromUser,
  comparePrices,
  getBrandFilterKey,
  normalize,
  stationMatchesSearch,
} from './utils/stationUtils'

type HomePageProps = {
  search: string
  onOpenStation: (stationId: string) => void
  accountState: AccountState
}

export default function HomePage({ search, onOpenStation, accountState }: HomePageProps) {
  const params = new URLSearchParams(search)
  const initialScope = params.get('scope')
  const initialSort = params.get('sort')
  const initialPage = Number(params.get('page'))
  const scrollToRestore = useRef<number | null>(window.history.state?.scrollY ?? null)
  const favoriteIds = useMemo(() => new Set(accountState.favoriteIds), [accountState.favoriteIds])
  const { stations, isLoading, error, reload, freshness } = useStations()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [brandFilter, setBrandFilter] = useState(params.get('brand') ?? '')
  const [municipalityFilter, setMunicipalityFilter] = useState(params.get('municipality') ?? '')
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>(initialScope === 'all' ? 'all' : 'nearby')
  const [fuelSort, setFuelSort] = useState<SortField>(initialSort === 'gasoline95E5' || initialSort === 'dieselA' ? initialSort : 'none')
  const [currentPage, setCurrentPage] = useState(Number.isSafeInteger(initialPage) && initialPage > 0 ? initialPage : 1)
  const [litres, setLitres] = useState('')
  const [costFuel, setCostFuel] = useState<FuelPriceField>('gasoline95E5')

  useEffect(() => {
    const next = new URLSearchParams()
    if (query) next.set('q', query)
    if (brandFilter) next.set('brand', brandFilter)
    if (municipalityFilter) next.set('municipality', municipalityFilter)
    if (scopeFilter !== 'nearby') next.set('scope', scopeFilter)
    if (fuelSort !== 'none') next.set('sort', fuelSort)
    if (currentPage > 1) next.set('page', String(currentPage))
    const queryString = next.toString()
    window.history.replaceState(window.history.state, '', queryString ? `/?${queryString}` : '/')
  }, [query, brandFilter, municipalityFilter, scopeFilter, fuelSort, currentPage])

  useEffect(() => {
    if (!isLoading && stations.length > 0 && scrollToRestore.current !== null) {
      window.scrollTo(0, scrollToRestore.current)
      scrollToRestore.current = null
      window.history.replaceState({ ...window.history.state, scrollY: null }, '', window.location.href)
    }
  }, [isLoading, stations])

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
  const litresNumber = Number(litres)
  const validLitres = litres.trim() !== '' && Number.isFinite(litresNumber) && litresNumber > 0 && litresNumber <= 1000 ? litresNumber : null
  const cheapestPrice = filteredStations.reduce<number | null>((lowest, station) => {
    const price = station[costFuel]
    return typeof price === 'number' && Number.isFinite(price) && price > 0 && (lowest === null || price < lowest) ? price : lowest
  }, null)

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
          <p className="eyebrow">Precios de combustible · España</p>
          <h1>CheckFuel</h1>
          <p className="home-intro">Encuentra y compara estaciones cerca de ti.</p>
        </div>
        <button className="button button-dark icon-action" type="button" onClick={reload} disabled={isLoading}>
          <span aria-hidden="true">↻</span>
          <span>{isLoading ? 'Cargando' : 'Recargar'}</span>
        </button>
      </section>

      <StationFreshness freshness={freshness} />

      <SummaryGrid stations={filteredStations} />

      <section className="search-panel" aria-labelledby="search-heading">
      <div className="section-heading">
        <div><p className="eyebrow">Encuentra tu estación</p><h2 id="search-heading">Búsqueda y filtros</h2></div>
      </div>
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
      </section>

      <section className="refuel-controls" aria-label="Calcular coste del repostaje">
        <div className="refuel-heading"><h2>Calcula tu repostaje</h2><p>Compara el coste entre tus resultados.</p></div>
        <label>Litros a repostar
          <input type="number" min="0.01" max="1000" step="0.01" value={litres} onChange={(event) => setLitres(event.target.value)} placeholder="Ej. 40" />
        </label>
        <label>Combustible
          <select value={costFuel} onChange={(event) => setCostFuel(event.target.value as FuelPriceField)}>
            <option value="gasoline95E5">Gasolina 95</option>
            <option value="dieselA">Gasóleo A</option>
          </select>
        </label>
        <span>Frente a la estación más barata de los resultados filtrados.</span>
        {litres !== '' && validLitres === null && <span role="status">Introduce una cantidad mayor que 0 y hasta 1000 litros.</span>}
      </section>

      {accountState.account && <ReportForm />}

      {(isLoading || error) && <StatusPanel message={error || 'Cargando estaciones...'} isError={Boolean(error)} />}

      <section className="results-layout">
        <div className="stations-column">
          <div className="section-heading results-heading" id="station-results"><div><p className="eyebrow">Explora tus opciones</p><h2>Estaciones</h2></div><div className="results-heading-actions"><span>{filteredStations.length} resultados</span><button className="button button-outline mobile-map-link" type="button" onClick={() => document.getElementById('map')?.scrollIntoView()}>Ver mapa</button></div></div>
          <StationTable stations={pageStations} onOpenStation={onOpenStation} accountState={accountState}
            litres={validLitres} costFuel={costFuel} cheapestPrice={cheapestPrice} />
          <Pagination
            currentPage={safeCurrentPage}
            pageSize={PAGE_SIZE}
            totalItems={filteredStations.length}
            onPageChange={setCurrentPage}
          />
        </div>

        <div className="map-column">
          <div className="section-heading results-heading"><div><p className="eyebrow">Encuentra tu ruta</p><h2>Mapa</h2></div></div>
          <StationMap stations={filteredStations} allStations={stations} municipality={municipalityFilter}
            userPosition={userPosition} onOpenStation={onOpenStation} />
        </div>
      </section>
    </main>
  )
}
