package com.example.checkfuel.client;

import com.example.checkfuel.dto.external.ExternalFuelApiResponse;
import com.example.checkfuel.dto.external.ExternalStationDto;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Component
public class FuelApiClient {

    private final ObjectMapper objectMapper;
    private final String baseUrl;
    private final int timeoutSeconds;

    public FuelApiClient(
            @Value("${fuel.api.base-url}") String baseUrl,
            @Value("${fuel.api.timeout-seconds}") int timeoutSeconds
    ) {
        this.objectMapper = new ObjectMapper();
        this.baseUrl = baseUrl;
        this.timeoutSeconds = timeoutSeconds;
    }

    public List<ExternalStationDto> fetchStations() {
        ExternalFuelApiResponse response = fetchResponse();

        if (response == null || response.stations() == null) {
            return Collections.emptyList();
        }

        return response.stations();
    }

    private ExternalFuelApiResponse fetchResponse() {
        ProcessBuilder processBuilder = new ProcessBuilder(
                "curl",
                "-sS",
                "--fail",
                "--max-time",
                String.valueOf(timeoutSeconds),
                stationsUrl()
        );
        processBuilder.redirectErrorStream(true);

        try {
            Process process = processBuilder.start();
            String body = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            boolean finished = process.waitFor(timeoutSeconds + 5L, TimeUnit.SECONDS);

            if (!finished) {
                process.destroyForcibly();
                throw new IllegalStateException("MITECO request timed out");
            }

            if (process.exitValue() != 0) {
                throw new IllegalStateException("MITECO request failed: " + body);
            }

            return objectMapper.readValue(body, ExternalFuelApiResponse.class);
        } catch (IOException exception) {
            throw new IllegalStateException("MITECO request failed", exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("MITECO request interrupted", exception);
        }
    }

    private String stationsUrl() {
        return baseUrl + "/EstacionesTerrestres/";
    }
}
