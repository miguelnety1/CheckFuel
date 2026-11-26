package com.example.checkfuel.service;

import com.example.checkfuel.client.FuelApiClient;
import com.example.checkfuel.mapper.StationMapper;
import com.example.checkfuel.model.Station;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class FuelService {

    private final FuelApiClient fuelApiClient;
    private final StationMapper stationMapper;

    private List<Station> cachedStations = List.of();
    private Instant lastUpdate = Instant.MIN;

    public FuelService(FuelApiClient fuelApiClient, StationMapper stationMapper) {
        this.fuelApiClient = fuelApiClient;
        this.stationMapper = stationMapper;
    }

    public synchronized List<Station> getStations() {

        if (cacheExpired()) {
            cachedStations = fuelApiClient
                    .fetchStations()
                    .stream()
                    .map(stationMapper::toModel)
                    .toList();
            lastUpdate = Instant.now();
        }
        return cachedStations;
    }

    public Optional<Station> getStationById(String id) {
        return getStations()
                .stream()
                .filter(station -> station.id().equals(id))
                .findFirst();
    }

    boolean cacheExpired() {
        return cachedStations.isEmpty()
                || lastUpdate.plus(Duration.ofMinutes(30)).isBefore(Instant.now());
    }
}
