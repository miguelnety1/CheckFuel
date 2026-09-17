package com.example.checkfuel.client;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class FuelClient {

    private final String stationsUrl;

    public FuelClient(@Value("${miteco.data.url}") String dataUrl) {
        this.stationsUrl = dataUrl + "EstacionesTerrestres/";
    }


    public String getStations() {
        ProcessBuilder processBuilder = new ProcessBuilder(
                "curl.exe",
                "-sS",
                "--fail",
                "--max-time",
                "90",
                stationsUrl
        );
        processBuilder.redirectErrorStream(true);

        try {
            Process process = processBuilder.start();
            String response = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);

            boolean finished = process.waitFor(Duration.ofSeconds(95).toMillis(), java.util.concurrent.TimeUnit.MILLISECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new IllegalStateException("MITECO request timed out");
            }

            if (process.exitValue() != 0) {
                throw new IllegalStateException("MITECO request failed: " + response);
            }

            return response;
        } catch (IOException exception) {
            throw new IllegalStateException("curl.exe is required to call MITECO from Java 25 on this machine", exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("MITECO request was interrupted", exception);
        }
    }


}
