package com.example.checkfuel;

import com.example.checkfuel.model.Station;
import com.example.checkfuel.service.FuelService;
import com.example.checkfuel.service.PriceHistoryService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@EnabledIfEnvironmentVariable(named = "CHECKFUEL_HISTORY_TEST_DB", matches = "true")
@SpringBootTest(properties = {"spring.sql.init.mode=always", "price-history.initial-delay-ms=3600000"})
class PriceHistoryDatabaseTests {
    @Autowired
    private PriceHistoryService history;
    @Autowired
    private DatabaseClient database;
    @MockitoBean
    private FuelService stations;

    @Test
    void collectionUpdatesDailySamplesAndRemovesOldData() {
        var today = LocalDate.now(ZoneOffset.UTC);
        database.sql("INSERT INTO station_price_history (station_id, observed_day, gasoline95_e5) VALUES (:id, :day, 1.100)")
                .bind("id", "history-test").bind("day", today.minusDays(30)).fetch().rowsUpdated().block(Duration.ofSeconds(10));
        database.sql("INSERT INTO station_price_history (station_id, observed_day, gasoline95_e5) VALUES (:id, :day, 1.200)")
                .bind("id", "history-test").bind("day", today.minusDays(29)).fetch().rowsUpdated().block(Duration.ofSeconds(10));
        var yesterday = today.minusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        when(stations.getSnapshot()).thenReturn(new FuelService.StationSnapshot(List.of(station("history-test", "1.300")), yesterday));
        history.collect();
        assertThat(history.findByStation("history-test")).extracting(point -> point.day()).contains(today.minusDays(1));
        when(stations.getSnapshot()).thenReturn(new FuelService.StationSnapshot(List.of(station("history-test", "1.500"), station("history-test-2", "1.600")), Instant.now()));
        history.collect();
        when(stations.getSnapshot()).thenReturn(new FuelService.StationSnapshot(List.of(station("history-test", "1.700"), station("history-test-2", "1.600")), Instant.now().plusMillis(1)));
        history.collect();

        var points = history.findByStation("history-test");
        assertThat(points).hasSize(3);
        assertThat(points.getFirst().day()).isEqualTo(today.minusDays(29));
        assertThat(points.getLast().day()).isEqualTo(today);
        assertThat(points.getLast().gasoline95E5()).isEqualByComparingTo("1.700");
        assertThat(points.getLast().dieselA()).isNull();
        assertThat(history.findByStation("history-test-2")).hasSize(1);
        var oldCount = database.sql("SELECT COUNT(*) AS count FROM station_price_history WHERE observed_day < :cutoff")
                .bind("cutoff", today.minusDays(29)).map((row, metadata) -> row.get("count", Long.class))
                .one().block(Duration.ofSeconds(10));
        assertThat(oldCount).isZero();
    }

    private Station station(String id, String price) {
        return new Station(id, null, null, null, null, null, null, null, null, null, new BigDecimal(price), null);
    }
}
