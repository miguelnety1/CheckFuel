package com.example.checkfuel.client;

import com.example.checkfuel.dto.external.ExternalFuelApiResponse;
import com.example.checkfuel.dto.external.ExternalStationDto;
import com.example.checkfuel.config.FuelClientConfig.FuelApiSettings;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Collections;
import java.util.List;

@Component
public class FuelApiClient {

    private final RestClient restClient;
    private final FuelApiSettings settings;

    public FuelApiClient(RestClient restClient, FuelApiSettings settings) {
        this.restClient = restClient;
        this.settings = settings;
    }

    public List<ExternalStationDto> fetchZaragozaStations() {
        ExternalFuelApiResponse response = restClient.get()
                .uri("/EstacionesTerrestres/FiltroProvincia/{provinceId}", settings.zaragozaProvinceId())
                .retrieve()
                .body(ExternalFuelApiResponse.class);

        if (response == null || response.stations() == null) {
            return Collections.emptyList();
        }

        return response.stations();
    }
}
