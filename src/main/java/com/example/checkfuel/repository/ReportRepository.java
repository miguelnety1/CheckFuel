package com.example.checkfuel.repository;

import com.example.checkfuel.model.Report;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;

public interface ReportRepository extends ReactiveCrudRepository<Report, Long> {
    @Query("SELECT * FROM reports WHERE id < :beforeId ORDER BY id DESC LIMIT 50")
    Flux<Report> findRecent(long beforeId);
}
