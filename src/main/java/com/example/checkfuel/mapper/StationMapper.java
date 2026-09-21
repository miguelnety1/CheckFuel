package com.example.checkfuel.mapper;

import com.example.checkfuel.dto.external.ExternalStationDto;
import com.example.checkfuel.model.Station;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class StationMapper {

    public Station toModel(ExternalStationDto externalStation) {
        return new Station(
                externalStation.id(),
                externalStation.postalCode(),
                externalStation.address(),
                externalStation.schedule(),
                parseDecimal(externalStation.latitude()),
                parseDecimal(externalStation.longitude()),
                externalStation.locality(),
                externalStation.municipality(),
                externalStation.province(),
                externalStation.brand(),
                parseDecimal(externalStation.gasoline95E5()),
                parseDecimal(externalStation.dieselA())
        );
    }

    private BigDecimal parseDecimal(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return new BigDecimal(value.replace(",", "."));
    }
}
