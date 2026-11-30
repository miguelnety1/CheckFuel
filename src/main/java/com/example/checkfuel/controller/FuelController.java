package com.example.checkfuel.controller;

import com.example.checkfuel.model.Station;
import com.example.checkfuel.service.FuelService;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.time.Duration;
import java.time.Instant;

@RestController
@RequestMapping("/api/v1")
public class FuelController {

    private final FuelService fuelService;
    private final Duration warningAge;

    public FuelController(FuelService fuelService, @Value("${fuel.cache.warning-minutes:60}") long warningMinutes) {
        this.fuelService = fuelService;
        this.warningAge = Duration.ofMinutes(warningMinutes);
    }

    @GetMapping("/stations")
    public ResponseEntity<List<Station>> getStations(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "30") Double radius) {
        var snapshot = fuelService.getSnapshot();
        List<Station> stations = snapshot.stations();

        if (lat != null && lng != null) {
            stations = stations.stream()
                    .filter(station -> station.latitude() != null && station.longitude() != null)
                    .filter(station -> calculateDistanceKm(lat, lng,
                            station.latitude().doubleValue(), station.longitude().doubleValue()) <= radius)
                    .toList();
        }

        return ResponseEntity.ok().header("X-Stations-Fetched-At", snapshot.fetchedAt().toString())
                .header("X-Stations-Stale-At", snapshot.fetchedAt().plus(warningAge).toString())
                .header("X-Stations-Stale", Boolean.toString(!Instant.now().isBefore(snapshot.fetchedAt().plus(warningAge))))
                .body(stations);
    }

    @GetMapping("/stations/{id}")
    public ResponseEntity<Station> getStationById(@PathVariable String id) {
        var snapshot = fuelService.getSnapshot();
        return snapshot.stations().stream().filter(station -> id.equals(station.id())).findFirst()
                .map(station -> ResponseEntity.ok().header("X-Stations-Fetched-At", snapshot.fetchedAt().toString())
                        .header("X-Stations-Stale-At", snapshot.fetchedAt().plus(warningAge).toString())
                        .header("X-Stations-Stale", Boolean.toString(!Instant.now().isBefore(snapshot.fetchedAt().plus(warningAge))))
                        .body(station))
                .orElse(ResponseEntity.notFound().build());
    }

    private double calculateDistanceKm(double latitudeFrom, double longitudeFrom,
                                       double latitudeTo, double longitudeTo) {
        double latitudeDistance = Math.toRadians(latitudeTo - latitudeFrom);
        double longitudeDistance = Math.toRadians(longitudeTo - longitudeFrom);
        double haversine = Math.sin(latitudeDistance / 2) * Math.sin(latitudeDistance / 2)
                + Math.cos(Math.toRadians(latitudeFrom)) * Math.cos(Math.toRadians(latitudeTo))
                * Math.sin(longitudeDistance / 2) * Math.sin(longitudeDistance / 2);
        haversine = Math.max(0, Math.min(1, haversine));
        double centralAngle = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
        return 6371 * centralAngle;
    }
}
