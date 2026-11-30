package com.example.checkfuel.service;

import com.example.checkfuel.model.PriceHistoryPoint;
import com.example.checkfuel.model.Station;
import io.r2dbc.spi.ConnectionFactory;
import io.r2dbc.spi.Statement;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@Service
public class PriceHistoryService {
    private static final Logger logger = LoggerFactory.getLogger(PriceHistoryService.class);
    private final FuelService fuelService;
    private final ConnectionFactory connections;
    private final DatabaseClient database;
    private Instant lastCollected;

    public PriceHistoryService(FuelService fuelService, ConnectionFactory connections, DatabaseClient database) {
        this.fuelService = fuelService;
        this.connections = connections;
        this.database = database;
    }

    @Scheduled(initialDelayString = "${price-history.initial-delay-ms:10000}", fixedDelayString = "${price-history.interval-ms:3600000}")
    public void collect() {
        try {
            var snapshot = fuelService.getSnapshot();
            if (snapshot.fetchedAt().equals(lastCollected)) return;
            var day = snapshot.fetchedAt().atZone(ZoneOffset.UTC).toLocalDate();
            var stations = snapshot.stations().stream()
                    .filter(station -> station.id() != null && !station.id().isBlank() && station.id().length() <= 32)
                    .filter(station -> station.gasoline95E5() != null || station.dieselA() != null)
                    .toList();
            database.sql("DELETE FROM station_price_history WHERE observed_day < :cutoff")
                    .bind("cutoff", LocalDate.now(ZoneOffset.UTC).minusDays(29)).fetch().rowsUpdated().block(Duration.ofSeconds(30));
            if (day.isBefore(LocalDate.now(ZoneOffset.UTC).minusDays(29))) return;
            Flux.fromIterable(stations).buffer(250)
                    .concatMap(batch -> saveBatch(batch, day))
                    .blockLast(Duration.ofMinutes(3));
            lastCollected = snapshot.fetchedAt();
        } catch (Exception exception) {
            logger.warn("No se pudo actualizar el histórico de precios", exception);
        }
    }

    private Mono<Void> saveBatch(List<Station> stations, LocalDate day) {
        return Mono.usingWhen(Mono.from(connections.create()), connection -> {
            Statement statement = connection.createStatement("""
                    INSERT INTO station_price_history (station_id, observed_day, gasoline95_e5, diesel_a)
                    VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE
                    gasoline95_e5 = VALUES(gasoline95_e5), diesel_a = VALUES(diesel_a)
                    """);
            for (int index = 0; index < stations.size(); index++) {
                var station = stations.get(index);
                statement.bind(0, station.id()).bind(1, day);
                if (station.gasoline95E5() == null) statement.bindNull(2, BigDecimal.class);
                else statement.bind(2, station.gasoline95E5());
                if (station.dieselA() == null) statement.bindNull(3, BigDecimal.class);
                else statement.bind(3, station.dieselA());
                if (index < stations.size() - 1) statement.add();
            }
            return Flux.from(statement.execute()).flatMap(result -> result.getRowsUpdated()).then();
        }, connection -> Mono.from(connection.close()));
    }

    public List<PriceHistoryPoint> findByStation(String stationId) {
        return database.sql("""
                SELECT observed_day, gasoline95_e5, diesel_a FROM station_price_history
                WHERE station_id = :stationId AND observed_day >= :cutoff ORDER BY observed_day
                """)
                .bind("stationId", stationId).bind("cutoff", LocalDate.now(ZoneOffset.UTC).minusDays(29))
                .map((row, metadata) -> new PriceHistoryPoint(row.get("observed_day", LocalDate.class),
                        row.get("gasoline95_e5", BigDecimal.class), row.get("diesel_a", BigDecimal.class)))
                .all().collectList().block(Duration.ofSeconds(10));
    }
}
