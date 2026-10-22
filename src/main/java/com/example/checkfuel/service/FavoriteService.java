package com.example.checkfuel.service;

import com.example.checkfuel.model.FavoriteStation;
import com.example.checkfuel.repository.FavoriteStationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.List;

@Service
public class FavoriteService {

    private final FavoriteStationRepository favorites;
    private final AccountService accounts;
    private final FuelService stations;
    private final DatabaseClient database;

    public FavoriteService(FavoriteStationRepository favorites, AccountService accounts,
                           FuelService stations, DatabaseClient database) {
        this.favorites = favorites;
        this.accounts = accounts;
        this.stations = stations;
        this.database = database;
    }

    public List<String> findByUser(String email) {
        var userId = accounts.findByEmail(email).id();
        return favorites.findByUserId(userId).map(FavoriteStation::stationId)
                .collectList().block(Duration.ofSeconds(10));
    }

    public void add(String email, String stationId) {
        var userId = accounts.findByEmail(email).id();
        if (stations.getStationById(stationId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Estación no encontrada");
        }
        database.sql("INSERT INTO stations (id) VALUES (:stationId) ON DUPLICATE KEY UPDATE id = VALUES(id)")
                .bind("stationId", stationId).fetch().rowsUpdated()
                .then(database.sql("""
                        INSERT INTO favorite_stations (user_id, station_id) VALUES (:userId, :stationId)
                        ON DUPLICATE KEY UPDATE station_id = VALUES(station_id)
                        """)
                        .bind("userId", userId).bind("stationId", stationId).fetch().rowsUpdated())
                .block(Duration.ofSeconds(10));
    }

    public void remove(String email, String stationId) {
        var userId = accounts.findByEmail(email).id();
        favorites.deleteByUserIdAndStationId(userId, stationId).block(Duration.ofSeconds(10));
    }
}
