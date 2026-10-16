package com.example.checkfuel.repository;

import com.example.checkfuel.model.FavoriteStation;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface FavoriteStationRepository extends ReactiveCrudRepository<FavoriteStation, Long> {

    Flux<FavoriteStation> findByUserId(Long userId);

    Flux<FavoriteStation> findByStationId(String stationId);

    Mono<Boolean> existsByUserIdAndStationId(Long userId, String stationId);

    Mono<Void> deleteByUserIdAndStationId(Long userId, String stationId);
}
