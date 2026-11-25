package com.example.checkfuel.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Table("reports")
public record Report(@Id Long id, Long userId, String stationId, String description, String status, Instant createdAt) {
}
