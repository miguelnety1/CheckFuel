package com.example.checkfuel.model;

import java.math.BigDecimal;

public record Station(
        String id,
        String postalCode,
        String address,
        String schedule,
        BigDecimal latitude,
        BigDecimal longitude,
        String locality,
        String municipality,
        String province,
        String brand,
        BigDecimal gasoline95E5,
        BigDecimal dieselA
) {
}
