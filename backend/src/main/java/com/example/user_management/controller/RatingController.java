package com.example.user_management.controller;

import com.example.user_management.dto.RatingRequest;
import com.example.user_management.entity.Rating;
import com.example.user_management.security.CurrentUser;
import com.example.user_management.service.RatingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/ratings")
public class RatingController {

    private final RatingService ratingService;
    private final CurrentUser currentUser;

    public RatingController(RatingService ratingService, CurrentUser currentUser) {
        this.ratingService = ratingService;
        this.currentUser = currentUser;
    }

    // A passenger rates the driver of their own completed ride.
    @PreAuthorize("hasAnyRole('PASSENGER', 'DRIVER')")
    @PostMapping
    public ResponseEntity<Rating> createRating(
            Authentication authentication,
            @RequestBody RatingRequest request) {

        Rating rating = ratingService.createRating(
                currentUser.require(authentication),
                request.getRideId(),
                request.getGivenById(),
                request.getGivenToId(),
                request.getStars(),
                request.getFeedback()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(rating);
    }

    // Participants of the ride, or an admin.
    @GetMapping("/ride/{rideId}")
    public ResponseEntity<List<Rating>> getRatingsByRide(
            Authentication authentication,
            @PathVariable String rideId) {
        return ResponseEntity.ok(
                ratingService.getRatingsByRide(rideId, currentUser.require(authentication)));
    }

    // Yourself, or an admin.
    @GetMapping("/given-by/{userId}")
    public ResponseEntity<List<Rating>> getRatingsGivenByUser(
            Authentication authentication,
            @PathVariable String userId) {
        return ResponseEntity.ok(
                ratingService.getRatingsGivenByUser(userId, currentUser.require(authentication)));
    }

    @GetMapping("/received-by/{userId}")
    public ResponseEntity<List<Rating>> getRatingsReceivedByUser(
            Authentication authentication,
            @PathVariable String userId) {
        return ResponseEntity.ok(
                ratingService.getRatingsReceivedByUser(userId, currentUser.require(authentication)));
    }
}
