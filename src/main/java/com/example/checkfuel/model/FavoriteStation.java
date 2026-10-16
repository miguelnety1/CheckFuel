package com.example.checkfuel.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Table("favorite_stations")
public record FavoriteStation(
        @Id Long id,
        Long userId,
        String stationId,
        Instant createdAt
) {
}
