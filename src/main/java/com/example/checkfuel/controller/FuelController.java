package com.example.checkfuel.controller;

import com.example.checkfuel.model.Station;
import com.example.checkfuel.service.FuelService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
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
    public List<Station> getStations() {
        return fuelService.getZaragozaStations();
    }
}
