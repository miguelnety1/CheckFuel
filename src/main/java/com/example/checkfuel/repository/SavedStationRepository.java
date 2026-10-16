package com.example.checkfuel.repository;

import com.example.checkfuel.model.SavedStation;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;

public interface SavedStationRepository extends ReactiveCrudRepository<SavedStation, String> {
}
