package com.example.user_management.controller;

import com.example.user_management.dto.RatingRequest;
import com.example.user_management.entity.Rating;
import com.example.user_management.service.RatingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ratings")
public class RatingController {

    private final RatingService ratingService;

    public RatingController(RatingService ratingService) {
        this.ratingService = ratingService;
    }

    @PreAuthorize("hasAnyRole('PASSENGER', 'DRIVER')")
    @PostMapping
    public ResponseEntity<Rating> createRating(
            @RequestBody RatingRequest request) {

        Rating rating = ratingService.createRating(
                request.getRideId(),
                request.getGivenById(),
                request.getGivenToId(),
                request.getStars(),
                request.getFeedback()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(rating);
    }

    @GetMapping("/ride/{rideId}")
    public ResponseEntity<List<Rating>> getRatingsByRide(
            @PathVariable String rideId) {

        return ResponseEntity.ok(
                ratingService.getRatingsByRide(rideId)
        );
    }

    @GetMapping("/given-by/{userId}")
    public ResponseEntity<List<Rating>> getRatingsGivenByUser(
            @PathVariable String userId) {

        return ResponseEntity.ok(
                ratingService.getRatingsGivenByUser(userId)
        );
    }

    @GetMapping("/received-by/{userId}")
    public ResponseEntity<List<Rating>> getRatingsReceivedByUser(
            @PathVariable String userId) {

        return ResponseEntity.ok(
                ratingService.getRatingsReceivedByUser(userId)
        );
    }
}