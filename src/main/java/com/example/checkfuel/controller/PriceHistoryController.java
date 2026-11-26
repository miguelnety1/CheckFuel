package com.example.checkfuel.controller;

import com.example.checkfuel.model.PriceHistoryPoint;
import com.example.checkfuel.service.PriceHistoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class PriceHistoryController {
    private final PriceHistoryService history;

    public PriceHistoryController(PriceHistoryService history) {
        this.history = history;
    }

    @GetMapping("/api/v1/stations/{stationId}/price-history")
    public List<PriceHistoryPoint> history(@PathVariable String stationId) {
        return history.findByStation(stationId);
    }
}
