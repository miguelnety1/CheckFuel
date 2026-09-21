package com.example.checkfuel.config;

import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.util.Timeout;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class FuelClientConfig {

    @Bean
    public FuelApiSettings fuelApiSettings(
            @Value("${fuel.api.base-url}") String baseUrl,
            @Value("${fuel.api.zaragoza-province-id}") String zaragozaProvinceId,
            @Value("${fuel.api.timeout-seconds}") int timeoutSeconds
    ) {
        return new FuelApiSettings(baseUrl, zaragozaProvinceId, timeoutSeconds);
    }

    @Bean
    public RestClient fuelRestClient(FuelApiSettings settings) {
        RequestConfig requestConfig = RequestConfig.custom()
                .setConnectTimeout(Timeout.ofSeconds(20))
                .setResponseTimeout(Timeout.ofSeconds(settings.timeoutSeconds()))
                .build();

        CloseableHttpClient httpClient = HttpClients.custom()
                .setDefaultRequestConfig(requestConfig)
                .evictExpiredConnections()
                .build();

        return RestClient.builder()
                .baseUrl(settings.baseUrl())
                .requestFactory(new HttpComponentsClientHttpRequestFactory(httpClient))
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    public record FuelApiSettings(
            String baseUrl,
            String zaragozaProvinceId,
            int timeoutSeconds
    ) {
    }
}
