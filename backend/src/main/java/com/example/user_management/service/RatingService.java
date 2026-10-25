package com.example.user_management.service;

import com.example.user_management.entity.Rating;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.User;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ConflictException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.exception.NotFoundException;
import com.example.user_management.repository.RatingRepository;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.repository.UserRepository;
import com.example.user_management.security.CurrentUser;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class RatingService {

    private final RatingRepository ratingRepository;
    private final RideRepository rideRepository;
    private final UserRepository userRepository;

    public RatingService(RatingRepository ratingRepository,
                         RideRepository rideRepository,
                         UserRepository userRepository) {
        this.ratingRepository = ratingRepository;
        this.rideRepository = rideRepository;
        this.userRepository = userRepository;
    }

    // A passenger rates the driver of THEIR OWN completed ride.
    public Rating createRating(
            User actor,
            String rideId,
            String givenById,
            String givenToId,
            Integer stars,
            String feedback) {

        if (givenById != null && !givenById.equals(actor.getId())) {
            throw new ForbiddenException("You can only leave ratings as yourself.");
        }
        if (rideId == null || givenToId == null) {
            throw new BadRequestException("Ride and driver are required");
        }

        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));
        User givenTo = userRepository.findById(givenToId)
                .orElseThrow(() -> new NotFoundException("Driver not found"));

        if (ride.getStatus() != RideStatus.COMPLETED) {
            throw new BadRequestException("A rating can only be created for a completed ride");
        }
        if (!ride.getPassenger().getId().equals(actor.getId())) {
            throw new ForbiddenException("Only the passenger can rate the driver");
        }
        if (ride.getDriver() == null) {
            throw new BadRequestException("This ride does not have a driver");
        }
        if (!ride.getDriver().getUser().getId().equals(givenToId)) {
            throw new BadRequestException("Passenger can only rate the driver of this ride");
        }
        if (stars == null || stars < 1 || stars > 5) {
            throw new BadRequestException("Rating must be between 1 and 5 stars");
        }

        for (Rating existingRating : ratingRepository.findByRideId(rideId)) {
            if (existingRating.getGivenBy().getId().equals(actor.getId())) {
                throw new ConflictException("You have already rated this ride");
            }
        }

        Rating rating = new Rating();
        rating.setRide(ride);
        rating.setGivenBy(actor);
        rating.setGivenTo(givenTo);
        rating.setStars(stars);
        rating.setFeedback(feedback != null && feedback.length() > 255
                ? feedback.substring(0, 255) : feedback);
        rating.setCreatedAt(LocalDateTime.now());

        return ratingRepository.save(rating);
    }

    // Only the passenger / driver of that ride, or an admin.
    public List<Rating> getRatingsByRide(String rideId, User actor) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));
        if (!CurrentUser.isAdmin(actor)) {
            boolean isPassenger = ride.getPassenger() != null
                    && ride.getPassenger().getId().equals(actor.getId());
            boolean isDriver = ride.getDriver() != null
                    && ride.getDriver().getUser().getId().equals(actor.getId());
            if (!isPassenger && !isDriver) {
                throw new ForbiddenException("You are not part of this ride.");
            }
        }
        return ratingRepository.findByRideId(rideId);
    }

    // Yourself, or an admin.
    public List<Rating> getRatingsGivenByUser(String userId, User actor) {
        assertSelfOrAdmin(userId, actor);
        return ratingRepository.findByGivenById(userId);
    }

    public List<Rating> getRatingsReceivedByUser(String userId, User actor) {
        assertSelfOrAdmin(userId, actor);
        return ratingRepository.findByGivenToId(userId);
    }

    private void assertSelfOrAdmin(String userId, User actor) {
        if (!CurrentUser.isAdmin(actor) && !actor.getId().equals(userId)) {
            throw new ForbiddenException("You can only view your own ratings.");
        }
    }
}
