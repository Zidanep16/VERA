package com.example.user_management.controller;

import com.example.user_management.dto.RideRequest;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.User;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.security.CurrentUser;
import com.example.user_management.service.RideService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/rides")
public class RideController {

    private final RideService rideService;
    private final CurrentUser currentUser;

    public RideController(RideService rideService, CurrentUser currentUser) {
        this.rideService = rideService;
        this.currentUser = currentUser;
    }

    // A passenger books a ride for THEIR OWN account (and must be verified).
    @PreAuthorize("hasRole('PASSENGER')")
    @PostMapping
    public ResponseEntity<Ride> requestRide(
            Authentication authentication,
            @RequestBody @Valid RideRequest request) {

        User passenger = currentUser.require(authentication);
        Ride ride = rideService.requestRide(
                passenger,
                request.getPassengerId(),
                request.getPickupAddress(),
                request.getPickupLatitude(),
                request.getPickupLongitude(),
                request.getDropoffAddress(),
                request.getDropoffLatitude(),
                request.getDropoffLongitude(),
                request.getRideType(),
                request.getScheduledTime(),
                request.getEstimatedPrice(),
                request.getDistanceKm(),
                request.getDurationMinutes()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ride);
    }

    // The passenger, the assigned driver, or an admin.
    @GetMapping("/{rideId}")
    public Ride getRideById(Authentication authentication, @PathVariable String rideId) {
        return rideService.getRideById(rideId, currentUser.require(authentication));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public List<Ride> getAllRides() {
        return rideService.getAllRides();
    }

    // Yourself (or an admin).
    @GetMapping("/passenger/{passengerId}")
    public List<Ride> getPassengerRides(Authentication authentication,
                                        @PathVariable String passengerId) {
        return rideService.getPassengerRides(passengerId, currentUser.require(authentication));
    }

    // Your own driver profile (or an admin).
    @GetMapping("/driver/{driverId}")
    public List<Ride> getDriverRides(Authentication authentication,
                                     @PathVariable String driverId) {
        return rideService.getDriverRides(driverId, currentUser.require(authentication));
    }

    // Admin: any status. Driver: only PENDING requests, in a trimmed form without
    // the passenger's contact details.
    @PreAuthorize("hasAnyRole('ADMIN', 'DRIVER')")
    @GetMapping("/status/{status}")
    public ResponseEntity<?> getRidesByStatus(Authentication authentication,
                                              @PathVariable RideStatus status) {
        User user = currentUser.require(authentication);
        if (CurrentUser.isAdmin(user)) {
            return ResponseEntity.ok(rideService.getRidesByStatus(status));
        }
        if (status != RideStatus.PENDING) {
            throw new ForbiddenException("Drivers can only list pending ride requests.");
        }
        return ResponseEntity.ok(rideService.getPendingRidesForDriver(user));
    }

    // driverId must be YOUR driver profile.
    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/accept")
    public Ride acceptRide(Authentication authentication,
                           @PathVariable String rideId,
                           @RequestParam String driverId) {
        return rideService.acceptRide(rideId, driverId, currentUser.require(authentication));
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/arriving")
    public Ride driverArriving(Authentication authentication, @PathVariable String rideId) {
        return rideService.driverArriving(rideId, currentUser.require(authentication));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{rideId}/assign")
    public Ride assignDriver(@PathVariable String rideId, @RequestParam String driverId) {
        return rideService.assignDriver(rideId, driverId);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/start")
    public Ride startRide(Authentication authentication, @PathVariable String rideId) {
        return rideService.startRide(rideId, currentUser.require(authentication));
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/complete")
    public Ride completeRide(Authentication authentication,
                             @PathVariable String rideId,
                             @RequestParam Double finalPrice) {
        return rideService.completeRide(rideId, finalPrice, currentUser.require(authentication));
    }

    // The ride's passenger, its assigned driver, or an admin.
    @PreAuthorize("hasAnyRole('PASSENGER', 'DRIVER', 'ADMIN')")
    @PutMapping("/{rideId}/cancel")
    public Ride cancelRide(Authentication authentication, @PathVariable String rideId) {
        return rideService.cancelRide(rideId, currentUser.require(authentication));
    }
}
