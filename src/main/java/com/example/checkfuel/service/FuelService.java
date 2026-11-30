package com.example.checkfuel.service;

import com.example.checkfuel.client.FuelApiClient;
import com.example.checkfuel.mapper.StationMapper;
import com.example.checkfuel.model.Station;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@Service
public class FuelService {
    private static final Logger logger = LoggerFactory.getLogger(FuelService.class);
    private final FuelApiClient fuelApiClient;
    private final StationMapper stationMapper;
    private final Duration refreshInterval;
    private final Duration maxAge;
    private final Duration retryDelay;
    private final Clock clock;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile StationSnapshot snapshot;
    private CompletableFuture<StationSnapshot> refresh;
    private Instant retryAfter = Instant.MIN;

    public record StationSnapshot(List<Station> stations, Instant fetchedAt) {
        public StationSnapshot {
            stations = List.copyOf(stations);
        }
    }

    @Autowired
    public FuelService(FuelApiClient fuelApiClient, StationMapper stationMapper,
                       @Value("${fuel.cache.refresh-minutes:30}") long refreshMinutes,
                       @Value("${fuel.cache.max-age-hours:24}") long maxAgeHours,
                       @Value("${fuel.cache.retry-seconds:60}") long retrySeconds) {
        this(fuelApiClient, stationMapper, Duration.ofMinutes(refreshMinutes), Duration.ofHours(maxAgeHours),
                Duration.ofSeconds(retrySeconds), Clock.systemUTC());
    }

    FuelService(FuelApiClient fuelApiClient, StationMapper stationMapper, Duration refreshInterval,
                Duration maxAge, Duration retryDelay, Clock clock) {
        this.fuelApiClient = fuelApiClient;
        this.stationMapper = stationMapper;
        this.refreshInterval = refreshInterval;
        this.maxAge = maxAge;
        this.retryDelay = retryDelay;
        this.clock = clock;
    }

    public StationSnapshot getSnapshot() {
        var current = snapshot;
        var now = clock.instant();
        if (current != null && now.isBefore(current.fetchedAt().plus(refreshInterval))) return current;
        var pending = startRefresh(now);
        current = snapshot;
        if (current != null && now.isBefore(current.fetchedAt().plus(maxAge))) return current;
        if (pending == null) throw unavailable();
        try {
            return pending.get(100, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (ExecutionException | TimeoutException exception) {
            throw unavailable();
        }
    }

    public List<Station> getStations() {
        return getSnapshot().stations();
    }

    public Optional<Station> getStationById(String id) {
        return getStations().stream().filter(station -> id.equals(station.id())).findFirst();
    }

    private synchronized CompletableFuture<StationSnapshot> startRefresh(Instant now) {
        if (refresh != null) return refresh;
        if (snapshot != null && now.isBefore(snapshot.fetchedAt().plus(refreshInterval))) return null;
        if (now.isBefore(retryAfter)) return null;
        var pending = new CompletableFuture<StationSnapshot>();
        refresh = pending;
        executor.execute(() -> {
            try {
                var stations = fuelApiClient.fetchStations().stream().map(stationMapper::toModel).toList();
                if (stations.isEmpty() || stations.stream().noneMatch(station -> station.id() != null && !station.id().isBlank())) {
                    throw new IllegalStateException("La fuente no devolvió estaciones válidas");
                }
                var updated = new StationSnapshot(stations, clock.instant());
                synchronized (this) {
                    snapshot = updated;
                    retryAfter = Instant.MIN;
                    refresh = null;
                }
                pending.complete(updated);
            } catch (Exception exception) {
                logger.warn("No se pudieron actualizar las estaciones; se conserva la última respuesta válida", exception);
                synchronized (this) {
                    retryAfter = clock.instant().plus(retryDelay);
                    refresh = null;
                }
                pending.completeExceptionally(exception);
            }
        });
        return pending;
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Datos de estaciones no disponibles. Inténtalo de nuevo más tarde");
    }

    @PreDestroy
    public void close() {
        executor.shutdownNow();
    }
}
