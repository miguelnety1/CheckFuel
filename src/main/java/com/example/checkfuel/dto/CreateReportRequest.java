package com.example.checkfuel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateReportRequest(@NotBlank @Size(max = 2000) String description,
                                  @Size(max = 32) String stationId) {
}
