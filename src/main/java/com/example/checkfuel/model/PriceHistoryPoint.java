package com.example.checkfuel.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PriceHistoryPoint(LocalDate day, BigDecimal gasoline95E5, BigDecimal dieselA) {
}
