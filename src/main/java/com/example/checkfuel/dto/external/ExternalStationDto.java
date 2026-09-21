package com.example.checkfuel.dto.external;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ExternalStationDto(
        @JsonProperty("IDEESS") String id,
        @JsonProperty("C.P.") String postalCode,
        @JsonProperty("Direcci\u00f3n") String address,
        @JsonProperty("Horario") String schedule,
        @JsonProperty("Latitud") String latitude,
        @JsonProperty("Longitud (WGS84)") String longitude,
        @JsonProperty("Localidad") String locality,
        @JsonProperty("Municipio") String municipality,
        @JsonProperty("Provincia") String province,
        @JsonProperty("R\u00f3tulo") String brand,
        @JsonProperty("Precio Gasolina 95 E5") String gasoline95E5,
        @JsonProperty("Precio Gasoleo A") String dieselA
) {
}
