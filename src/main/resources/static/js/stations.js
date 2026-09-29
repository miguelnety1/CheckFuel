const state = {
    stations: [],
    filteredStations: [],
    currentPage: 1,
    userPosition: null
};

const PAGE_SIZE = 20;
const NEARBY_STATIONS_LIMIT = 20;

const MAIN_BRAND_FILTERS = {
    repsol: ["repsol"],
    moeve: ["moeve", "cepsa"],
    bp: ["bp"],
    galp: ["galp"]
};

const elements = {
    refreshButton: document.querySelector("#refreshButton"),
    searchInput: document.querySelector("#searchInput"),
    municipalityFilter: document.querySelector("#municipalityFilter"),
    brandFilter: document.querySelector("#brandFilter"),
    scopeFilter: document.querySelector("#scopeFilter"),
    fuelSort: document.querySelector("#fuelSort"),
    paginationBar: document.querySelector("#paginationBar"),
    paginationSummary: document.querySelector("#paginationSummary"),
    previousPageButton: document.querySelector("#previousPageButton"),
    nextPageButton: document.querySelector("#nextPageButton"),
    statusPanel: document.querySelector("#statusPanel"),
    tableBody: document.querySelector("#stationsTableBody"),
    totalStations: document.querySelector("#totalStations"),
    bestGasoline: document.querySelector("#bestGasoline"),
    bestDiesel: document.querySelector("#bestDiesel")
};

document.addEventListener("DOMContentLoaded", () => {
    elements.refreshButton.addEventListener("click", loadStations);
    elements.searchInput.addEventListener("input", applyFilters);
    elements.municipalityFilter.addEventListener("change", applyFilters);
    elements.brandFilter.addEventListener("change", applyFilters);
    elements.scopeFilter.addEventListener("change", applyFilters);
    elements.fuelSort.addEventListener("change", applyFilters);
    elements.previousPageButton.addEventListener("click", () => changePage(-1));
    elements.nextPageButton.addEventListener("click", () => changePage(1));
    elements.tableBody.addEventListener("click", openStationDetail);

    loadStations();
    initializeMap();
});

let map;
let userMarker;
let stationClusterGroup;

function initializeMap() {
    if (!window.L || !document.querySelector("#map")) {
        return;
    }

    map = L.map("map").setView([40.4168, -3.7038], 6);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    stationClusterGroup = L.markerClusterGroup ? L.markerClusterGroup() : L.layerGroup();
    map.addLayer(stationClusterGroup);

    setTimeout(() => map.invalidateSize(), 0);
    centerMapOnUserPosition();
}

function centerMapOnUserPosition() {
    if (!map || !navigator.geolocation) {
        elements.scopeFilter.value = "all";
        applyFilters();
        return;
    }

    navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
            const userPosition = [coords.latitude, coords.longitude];

            if (!Number.isFinite(userPosition[0]) || !Number.isFinite(userPosition[1])) {
                return;
            }

            state.userPosition = userPosition;
            map.setView(userPosition, 13);

            if (userMarker) {
                userMarker.setLatLng(userPosition);
            } else {
                userMarker = L.marker(userPosition).addTo(map);
            }

            applyFilters();
        },
        (error) => {
            console.warn(`Geolocation error (${error.code}): ${error.message}`);
            elements.scopeFilter.value = "all";
            applyFilters();
        },
        {
            enableHighAccuracy: true,
            maximumAge: 60000,
            timeout: 10000
        }
    );
}

async function loadStations() {
    setLoading(true);
    showStatus("Cargando estaciones...");

    try {
        const response = await fetch("/api/v1/stations");

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        state.stations = await response.json();
        populateMunicipalities(state.stations);
        applyFilters();
        hideStatus();
    } catch (error) {
        state.stations = [];
        state.filteredStations = [];
        state.currentPage = 1;
        renderPage();
        renderSummary([]);
        showStatus("No se pudieron cargar los datos de estaciones.", true);
    } finally {
        setLoading(false);
    }
}

function applyFilters() {
    state.currentPage = 1;
    updateFilteredStations();
    renderSummary(state.filteredStations);
    renderPage();
    renderMapMarkers();
}

function updateFilteredStations() {
    const search = normalize(elements.searchInput.value);
    const municipality = elements.municipalityFilter.value;
    const brand = elements.brandFilter.value;
    const scope = elements.scopeFilter.value;
    const sortField = elements.fuelSort.value;

    let filtered = state.stations
        .map((station) => ({
            ...station,
            distanceFromUser: calculateDistanceFromUser(station)
        }))
        .filter((station) => {
            const searchable = normalize([
                station.brand,
                station.municipality,
                station.locality,
                station.address,
                station.postalCode
            ].filter(Boolean).join(" "));

            const matchesSearch = !search || searchable.includes(search);
            const matchesMunicipality = !municipality || station.municipality === municipality;
            const matchesBrand = !brand || getBrandFilterKey(station.brand) === normalize(brand);

            return matchesSearch && matchesMunicipality && matchesBrand;
        });

    if (scope === "nearby" && state.userPosition) {
        filtered = filtered
            .filter((station) => Number.isFinite(station.distanceFromUser))
            .sort((a, b) => a.distanceFromUser - b.distanceFromUser)
            .slice(0, NEARBY_STATIONS_LIMIT);
    }

    if (sortField !== "none") {
        filtered = [...filtered].sort((a, b) => comparePrices(a[sortField], b[sortField]));
    }

    state.filteredStations = filtered;
}

function renderMapMarkers() {
    if (!map || !stationClusterGroup) {
        return;
    }

    stationClusterGroup.clearLayers();

    state.filteredStations
        .filter(hasCoordinates)
        .forEach((station) => {
            const marker = L.marker([Number(station.latitude), Number(station.longitude)]);
            marker.bindPopup(renderStationPopup(station));
            stationClusterGroup.addLayer(marker);
        });
}

function renderStationPopup(station) {
    return `
        <strong>${escapeHtml(station.brand || "Sin rotulo")}</strong><br>
        ${escapeHtml(station.address || "-")}<br>
        ${escapeHtml(station.municipality || "-")}<br>
        Gasolina 95: ${escapeHtml(formatValue(formatPrice(station.gasoline95E5)))}<br>
        Gasoleo A: ${escapeHtml(formatValue(formatPrice(station.dieselA)))}<br>
        <a href="/station-detail.html?id=${encodeURIComponent(station.id || "")}">Ver detalle</a>
    `;
}

function calculateDistanceFromUser(station) {
    if (!state.userPosition || !hasCoordinates(station)) {
        return null;
    }

    return calculateDistanceInMeters(
        state.userPosition[0],
        state.userPosition[1],
        Number(station.latitude),
        Number(station.longitude)
    );
}

function calculateDistanceInMeters(lat1, lng1, lat2, lng2) {
    const metersPerDegree = 111320;
    const averageLatitude = toRadians((lat1 + lat2) / 2);
    const y = (lat2 - lat1) * metersPerDegree;
    const x = (lng2 - lng1) * metersPerDegree * Math.cos(averageLatitude);

    return Math.sqrt(x ** 2 + y ** 2);
}

function toRadians(degrees) {
    return degrees * Math.PI / 180;
}

function hasCoordinates(station) {
    return Number.isFinite(Number(station.latitude)) && Number.isFinite(Number(station.longitude));
}


function renderPage() {
    const totalPages = getTotalPages();
    state.currentPage = Math.min(state.currentPage, totalPages);

    const startIndex = (state.currentPage - 1) * PAGE_SIZE;
    const pageStations = state.filteredStations.slice(startIndex, startIndex + PAGE_SIZE);

    renderTable(pageStations);
    renderPagination();
}

function renderPagination() {
    const totalStations = state.filteredStations.length;

    if (totalStations === 0) {
        elements.paginationBar.classList.add("d-none");
        elements.paginationSummary.textContent = "";
        return;
    }

    const totalPages = getTotalPages();
    const firstItem = (state.currentPage - 1) * PAGE_SIZE + 1;
    const lastItem = Math.min(state.currentPage * PAGE_SIZE, totalStations);

    elements.paginationSummary.textContent = `${firstItem}-${lastItem} de ${totalStations} estaciones`;
    elements.previousPageButton.disabled = state.currentPage <= 1;
    elements.nextPageButton.disabled = state.currentPage >= totalPages;
    elements.paginationBar.classList.remove("d-none");
}

function changePage(direction) {
    const nextPage = state.currentPage + direction;

    if (nextPage < 1 || nextPage > getTotalPages()) {
        return;
    }

    state.currentPage = nextPage;
    renderPage();
}

function getTotalPages() {
    return Math.max(1, Math.ceil(state.filteredStations.length / PAGE_SIZE));
}

function getBrandFilterKey(brand) {
    const normalizedBrand = normalize(brand);

    for (const [brandKey, aliases] of Object.entries(MAIN_BRAND_FILTERS)) {
        if (aliases.some((alias) => matchesBrandAlias(normalizedBrand, alias))) {
            return brandKey;
        }
    }

    return "otros";
}

function matchesBrandAlias(normalizedBrand, alias) {
    const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|\\s)${escapedAlias}(\\s|$)`, "i").test(normalizedBrand);
}

function populateMunicipalities(stations) {
    const currentValue = elements.municipalityFilter.value;
    const municipalities = [...new Set(stations.map((station) => station.municipality).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es"));

    elements.municipalityFilter.innerHTML = [
        `<option value="">Todos los municipios</option>`,
        ...municipalities.map((municipality) => (
            `<option value="${escapeAttribute(municipality)}">${escapeHtml(municipality)}</option>`
        ))
    ].join("");

    if (municipalities.includes(currentValue)) {
        elements.municipalityFilter.value = currentValue;
    }
}

function renderSummary(stations) {
    elements.totalStations.textContent = String(stations.length);
    elements.bestGasoline.textContent = formatBestPrice(stations, "gasoline95E5");
    elements.bestDiesel.textContent = formatBestPrice(stations, "dieselA");
}

function renderTable(stations) {
    if (stations.length === 0) {
        elements.tableBody.innerHTML = `
            <tr>
                <td class="empty-cell text-center py-4" colspan="6">Sin resultados</td>
            </tr>
        `;
        return;
    }

    elements.tableBody.innerHTML = stations.map((station) => `
        <tr class="station-row" data-station-id="${escapeAttribute(station.id || "")}">
            <td>
                <span class="station-brand">${escapeHtml(station.brand || "Sin rotulo")}</span>
                <span class="station-id">ID ${escapeHtml(station.id || "-")}</span>
            </td>
            <td>${escapeHtml(station.municipality || "-")}</td>
            <td>${escapeHtml(station.address || "-")}</td>
            <td>${formatPriceBadge(station.gasoline95E5)}</td>
            <td>${formatPriceBadge(station.dieselA)}</td>
            <td>${escapeHtml(station.schedule || "-")}</td>
        </tr>
    `).join("");
}

function openStationDetail(event) {
    const row = event.target.closest("[data-station-id]");
    if (!row || !row.dataset.stationId) {
        return;
    }

    window.location.href = `/station-detail.html?id=${encodeURIComponent(row.dataset.stationId)}`;
}

function formatBestPrice(stations, field) {
    const prices = stations
        .map((station) => station[field])
        .filter((price) => typeof price === "number");

    if (prices.length === 0) {
        return "-";
    }

    return formatPrice(Math.min(...prices));
}

function formatPriceBadge(price) {
    if (typeof price !== "number") {
        return `<span class="empty-cell">-</span>`;
    }

    return `<span class="price-badge">${formatPrice(price)}</span>`;
}

function formatPrice(price) {
    return `${price.toLocaleString("es-ES", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3
    })} EUR`;
}

function formatValue(value) {
    if (value === null || value === undefined || value === "") {
        return "-";
    }

    return String(value);
}

function comparePrices(a, b) {
    const left = typeof a === "number" ? a : Number.POSITIVE_INFINITY;
    const right = typeof b === "number" ? b : Number.POSITIVE_INFINITY;
    return left - right;
}

function normalize(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function showStatus(message, isError = false) {
    elements.statusPanel.textContent = message;
    elements.statusPanel.classList.toggle("error", isError);
    elements.statusPanel.classList.remove("d-none");
}

function hideStatus() {
    elements.statusPanel.classList.add("d-none");
    elements.statusPanel.classList.remove("error");
}

function setLoading(isLoading) {
    elements.refreshButton.disabled = isLoading;
    elements.refreshButton.querySelector("span").textContent = isLoading ? "Cargando" : "Recargar";
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeAttribute(value) {
    return escapeHtml(value);
}
