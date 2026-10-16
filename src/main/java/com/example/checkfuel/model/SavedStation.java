package com.example.checkfuel.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.math.BigDecimal;
import java.time.Instant;

@Table("stations")
public record SavedStation(
        @Id String id,
        String postalCode,
        String address,
        String schedule,
        BigDecimal latitude,
        BigDecimal longitude,
        String locality,
        String municipality,
        String province,
        String brand,
        Instant createdAt,
        Instant updatedAt
) {
}
