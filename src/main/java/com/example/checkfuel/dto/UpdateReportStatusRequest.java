package com.example.checkfuel.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record UpdateReportStatusRequest(@NotNull @Pattern(regexp = "PENDING|IN_REVIEW|RESOLVED") String status) {
}
