package com.example.checkfuel.controller;

import com.example.checkfuel.service.FavoriteService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/favorites")
public class FavoriteController {

    private final FavoriteService favorites;

    public FavoriteController(FavoriteService favorites) {
        this.favorites = favorites;
    }

    @GetMapping
    public List<String> list(Principal principal) {
        return favorites.findByUser(principal.getName());
    }

    @PutMapping("/{stationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(Principal principal, @PathVariable String stationId) {
        favorites.add(principal.getName(), stationId);
    }

    @DeleteMapping("/{stationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(Principal principal, @PathVariable String stationId) {
        favorites.remove(principal.getName(), stationId);
    }
}
