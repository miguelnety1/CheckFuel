package com.example.checkfuel.dto.external;

import com.example.checkfuel.model.Station;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ExternalFuelApiResponse(
        @JsonProperty("Fecha") String date,
        @JsonProperty("ListaEESSPrecio") List<ExternalStationDto> stations,
        @JsonProperty("Nota") String note,
        @JsonProperty("ResultadoConsulta") String queryResult
) {
}
