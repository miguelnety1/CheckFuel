package com.example.checkfuel.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Table("app_users")
public record UserAccount(
        @Id Long id,
        String email,
        String passwordHash,
        String displayName,
        String role,
        Instant createdAt,
        Instant updatedAt
) {
}
