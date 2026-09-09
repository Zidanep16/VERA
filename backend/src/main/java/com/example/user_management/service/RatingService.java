package com.example.user_management.service;

import com.example.user_management.entity.Rating;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.User;
import com.example.user_management.repository.RatingRepository;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class RatingService {

    private final RatingRepository ratingRepository;
    private final RideRepository rideRepository;
    private final UserRepository userRepository;

    public RatingService(
            RatingRepository ratingRepository,
            RideRepository rideRepository,
            UserRepository userRepository) {

        this.ratingRepository = ratingRepository;
        this.rideRepository = rideRepository;
        this.userRepository = userRepository;
    }

    public Rating createRating(
            String rideId,
            String givenById,
            String givenToId,
            Integer stars,
            String feedback) {

        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));

        User givenBy = userRepository.findById(givenById)
                .orElseThrow(() -> new RuntimeException("Passenger not found"));

        User givenTo = userRepository.findById(givenToId)
                .orElseThrow(() -> new RuntimeException("Driver not found"));

        if (ride.getStatus() != RideStatus.COMPLETED) {
            throw new RuntimeException(
                    "A rating can only be created for a completed ride"
            );
        }

        if (!ride.getPassenger().getId().equals(givenById)) {
            throw new RuntimeException(
                    "Only the passenger can rate the driver"
            );
        }

        if (ride.getDriver() == null) {
            throw new RuntimeException(
                    "This ride does not have a driver"
            );
        }

        if (!ride.getDriver().getUser().getId().equals(givenToId)) {
            throw new RuntimeException(
                    "Passenger can only rate the driver of this ride"
            );
        }

        if (stars == null || stars < 1 || stars > 5) {
            throw new RuntimeException(
                    "Rating must be between 1 and 5 stars"
            );
        }

        List<Rating> existingRatings =
                ratingRepository.findByRideId(rideId);

        for (Rating existingRating : existingRatings) {

            if (existingRating.getGivenBy().getId().equals(givenById)) {
                throw new RuntimeException(
                        "You have already rated this ride"
                );
            }
        }

        Rating rating = new Rating();

        rating.setRide(ride);
        rating.setGivenBy(givenBy);
        rating.setGivenTo(givenTo);
        rating.setStars(stars);
        rating.setFeedback(feedback);
        rating.setCreatedAt(LocalDateTime.now());

        return ratingRepository.save(rating);
    }

    public List<Rating> getRatingsByRide(String rideId) {
        return ratingRepository.findByRideId(rideId);
    }

    public List<Rating> getRatingsGivenByUser(String userId) {
        return ratingRepository.findByGivenById(userId);
    }

    public List<Rating> getRatingsReceivedByUser(String userId) {
        return ratingRepository.findByGivenToId(userId);
    }
}