package com.example.checkfuel.service;

import com.example.checkfuel.client.FuelApiClient;
import com.example.checkfuel.dto.external.ExternalStationDto;
import com.example.checkfuel.mapper.StationMapper;
import com.example.checkfuel.model.Station;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class FuelServiceTests {
    private final FuelApiClient client = mock(FuelApiClient.class);
    private final StationMapper mapper = mock(StationMapper.class);
    private final MutableClock clock = new MutableClock();
    private final FuelService service = new FuelService(client, mapper, Duration.ofMinutes(30), Duration.ofHours(24), Duration.ofSeconds(60), clock);
    private final ExternalStationDto source = mock(ExternalStationDto.class);
    private final Station station = new Station("1", null, null, null, null, null, null, null, null, null, null, null);

    @AfterEach
    void close() {
        service.close();
    }

    @Test
    void refreshesInBackgroundOnceWhileReturningPreviousSnapshot() throws Exception {
        var started = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        when(mapper.toModel(source)).thenReturn(station);
        when(client.fetchStations()).thenReturn(List.of(source)).thenAnswer(invocation -> {
            started.countDown();
            if (!release.await(5, TimeUnit.SECONDS)) throw new IllegalStateException("Timed out");
            return List.of(source);
        });
        var original = service.getSnapshot();
        clock.advance(Duration.ofMinutes(31));
        try {
            assertThat(service.getSnapshot()).isEqualTo(original);
            assertThat(started.await(2, TimeUnit.SECONDS)).isTrue();
            assertThat(service.getSnapshot()).isEqualTo(original);
            verify(client, times(2)).fetchStations();
        } finally {
            release.countDown();
        }
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
        while (service.getSnapshot().fetchedAt().equals(original.fetchedAt()) && System.nanoTime() < deadline) Thread.sleep(10);
        assertThat(service.getSnapshot().fetchedAt()).isEqualTo(clock.instant());
    }

    @Test
    void rejectsEmptyInitialResponseAndLimitsRetries() {
        when(client.fetchStations()).thenReturn(List.of());
        assertThatThrownBy(service::getSnapshot).isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("503");
        assertThatThrownBy(service::getSnapshot).isInstanceOf(ResponseStatusException.class);
        verify(client, times(1)).fetchStations();
        clock.advance(Duration.ofSeconds(61));
        assertThatThrownBy(service::getSnapshot).isInstanceOf(ResponseStatusException.class);
        verify(client, times(2)).fetchStations();
    }

    @Test
    void preservesValidDataOnFailureButRejectsItAfterMaxAge() throws Exception {
        var failed = new CountDownLatch(1);
        when(mapper.toModel(source)).thenReturn(station);
        when(client.fetchStations()).thenReturn(List.of(source)).thenAnswer(invocation -> {
            failed.countDown();
            throw new IllegalStateException("source unavailable");
        });
        var original = service.getSnapshot();
        clock.advance(Duration.ofHours(2));
        assertThat(service.getSnapshot()).isEqualTo(original);
        assertThat(failed.await(2, TimeUnit.SECONDS)).isTrue();
        clock.advance(Duration.ofHours(23));
        assertThatThrownBy(service::getSnapshot).isInstanceOf(ResponseStatusException.class);
    }

    private static class MutableClock extends Clock {
        private final AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-01-01T00:00:00Z"));
        void advance(Duration duration) { now.updateAndGet(value -> value.plus(duration)); }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now.get(); }
    }
}
