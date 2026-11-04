package com.example.checkfuel.controller;

import com.example.checkfuel.model.Station;
import com.example.checkfuel.service.FuelService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class FuelController {

    private final FuelService fuelService;

    public FuelController(FuelService fuelService) {
        this.fuelService = fuelService;
    }

    @GetMapping("/stations")
    public ResponseEntity<List<Station>> getStations(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "30") Double radius) {
        List<Station> stations = fuelService.getStations();

        if (lat != null && lng != null) {
            stations = stations.stream()
                    .filter(station -> station.latitude() != null && station.longitude() != null)
                    .filter(station -> calculateDistanceKm(lat, lng,
                            station.latitude().doubleValue(), station.longitude().doubleValue()) <= radius)
                    .toList();
        }

        return ResponseEntity.ok(stations);
    }

    @GetMapping("/stations/{id}")
    public ResponseEntity<Station> getStationById(@PathVariable String id) {
        return fuelService.getStationById(id)
                .map(ResponseEntity::ok)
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
