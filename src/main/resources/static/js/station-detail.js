const elements = {
    title: document.querySelector("#stationTitle"),
    statusPanel: document.querySelector("#statusPanel"),
    mapActions: document.querySelector("#mapActions"),
    detailGrid: document.querySelector("#detailGrid")
};

document.addEventListener("DOMContentLoaded", loadStation);

async function loadStation() {
    const stationId = new URLSearchParams(window.location.search).get("id");

    if (!stationId) {
        showStatus("No se ha indicado ningun ID de estacion.", true);
        elements.title.textContent = "Estacion no indicada";
        return;
    }

    try {
        const response = await fetch(`/api/v1/stations/${encodeURIComponent(stationId)}`);

        if (response.status === 404) {
            showStatus("No se encontro ninguna estacion con ese ID.", true);
            elements.title.textContent = "Estacion no encontrada";
            return;
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const station = await response.json();
        renderStation(station);
    } catch (error) {
        showStatus("No se pudo cargar el detalle de la estacion.", true);
        elements.title.textContent = "Error de carga";
    }
}

function renderStation(station) {
    elements.title.textContent = station.brand || "Estacion sin rotulo";
    elements.statusPanel.classList.add("d-none");
    elements.detailGrid.classList.remove("d-none");
    renderMapActions(station);

    const fields = [
        ["ID EESS", station.id],
        ["Rotulo", station.brand],
        ["Provincia", station.province],
        ["Municipio", station.municipality],
        ["Localidad", station.locality],
        ["Codigo postal", station.postalCode],
        ["Direccion", station.address],
        ["Horario", station.schedule],
        ["Gasolina 95 E5", formatPrice(station.gasoline95E5)],
        ["Gasoleo A", formatPrice(station.dieselA)],
        ["Latitud", station.latitude],
        ["Longitud", station.longitude]
    ];

    elements.detailGrid.innerHTML = fields.map(([label, value]) => `
        <article class="detail-item">
            <span class="detail-label">${escapeHtml(label)}</span>
            <p class="detail-value">${escapeHtml(formatValue(value))}</p>
        </article>
    `).join("");
}

function renderMapActions(station) {
    if (!hasCoordinates(station)) {
        elements.mapActions.classList.add("d-none");
        elements.mapActions.innerHTML = "";
        return;
    }

    const coordinates = `${station.latitude},${station.longitude}`;
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`;
    const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coordinates)}`;

    elements.mapActions.innerHTML = `
        <a class="btn btn-outline-dark icon-action" href="${mapUrl}" target="_blank" rel="noopener noreferrer">
            <i class="bi bi-geo-alt" aria-hidden="true"></i>
            <span>Ver en Google Maps</span>
        </a>
        <a class="btn btn-dark icon-action" href="${directionsUrl}" target="_blank" rel="noopener noreferrer">
            <i class="bi bi-sign-turn-right" aria-hidden="true"></i>
            <span>Como llegar</span>
        </a>
    `;
    elements.mapActions.classList.remove("d-none");
}

function hasCoordinates(station) {
    return Number.isFinite(Number(station.latitude)) && Number.isFinite(Number(station.longitude));
}

function formatPrice(price) {
    if (typeof price !== "number") {
        return null;
    }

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

function showStatus(message, isError = false) {
    elements.statusPanel.textContent = message;
    elements.statusPanel.classList.toggle("error", isError);
    elements.statusPanel.classList.remove("d-none");
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
