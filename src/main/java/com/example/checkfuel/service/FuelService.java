package com.example.checkfuel.service;

import com.example.checkfuel.client.FuelApiClient;
import com.example.checkfuel.mapper.StationMapper;
import com.example.checkfuel.model.Station;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FuelService {

    private final FuelApiClient fuelApiClient;
    private final StationMapper stationMapper;

    public FuelService(FuelApiClient fuelApiClient, StationMapper stationMapper) {
        this.fuelApiClient = fuelApiClient;
        this.stationMapper = stationMapper;
    }

    public List<Station> getZaragozaStations() {
        return fuelApiClient.fetchZaragozaStations()
                .stream()
                .map(stationMapper::toModel)
                .toList();
    }
}
