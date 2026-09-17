package com.example.checkfuel.controller;

import com.example.checkfuel.client.FuelClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("api/v1/")
public class FuelController {

    private FuelClient fuelClient;

    public FuelController(FuelClient fuelClient) {
        this.fuelClient = fuelClient;
    }

    @GetMapping("stations/")
    public String estacionesTerrestres() {
        return fuelClient.getStations();
    }

}
