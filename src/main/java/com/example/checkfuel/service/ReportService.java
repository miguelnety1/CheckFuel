package com.example.checkfuel.service;

import com.example.checkfuel.dto.CreateReportRequest;
import com.example.checkfuel.model.Report;
import com.example.checkfuel.repository.ReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
public class ReportService {
    private final ReportRepository reports;
    private final AccountService accounts;
    private final FuelService stations;
    private final DatabaseClient database;

    public ReportService(ReportRepository reports, AccountService accounts, FuelService stations, DatabaseClient database) {
        this.reports = reports;
        this.accounts = accounts;
        this.stations = stations;
        this.database = database;
    }

    public Report create(String email, CreateReportRequest request) {
        var userId = accounts.findByEmail(email).id();
        var stationId = request.stationId();
        if (stationId != null) {
            if (stationId.isBlank() || stations.getStationById(stationId).isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Estación no encontrada");
            }
            database.sql("INSERT INTO stations (id) VALUES (:stationId) ON DUPLICATE KEY UPDATE id = VALUES(id)")
                    .bind("stationId", stationId).fetch().rowsUpdated().block(Duration.ofSeconds(10));
        }
        return reports.save(new Report(null, userId, stationId, request.description().strip(), "PENDING", Instant.now()))
                .block(Duration.ofSeconds(10));
    }

    public List<Report> recent(long beforeId) {
        return reports.findRecent(beforeId).collectList().block(Duration.ofSeconds(10));
    }

    public void updateStatus(long id, String status) {
        var updated = database.sql("UPDATE reports SET status = :status WHERE id = :id")
                .bind("status", status).bind("id", id).fetch().rowsUpdated().block(Duration.ofSeconds(10));
        if (updated == null || updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Reporte no encontrado");
    }
}
