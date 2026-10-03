package com.example.user_management.controller;

import com.example.user_management.dto.RideRequest;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.service.RideService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rides")
public class RideController {

    private final RideService rideService;

    public RideController(RideService rideService) {
        this.rideService = rideService;
    }

    @PreAuthorize("hasRole('PASSENGER')")
    @PostMapping
    public ResponseEntity<Ride> requestRide(
            @RequestBody @Valid RideRequest request) {

        Ride ride = rideService.requestRide(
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

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ride);
    }

    @GetMapping("/{rideId}")
    public Ride getRideById(@PathVariable String rideId) {
        return rideService.getRideById(rideId);
    }

    @GetMapping
    public List<Ride> getAllRides() {
        return rideService.getAllRides();
    }

    @GetMapping("/passenger/{passengerId}")
    public List<Ride> getPassengerRides(
            @PathVariable String passengerId) {

        return rideService.getPassengerRides(passengerId);
    }

    @GetMapping("/driver/{driverId}")
    public List<Ride> getDriverRides(
            @PathVariable String driverId) {

        return rideService.getDriverRides(driverId);
    }

    @GetMapping("/status/{status}")
    public List<Ride> getRidesByStatus(
            @PathVariable RideStatus status) {

        return rideService.getRidesByStatus(status);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/accept")
    public Ride acceptRide(
            @PathVariable String rideId,
            @RequestParam String driverId) {

        return rideService.acceptRide(rideId, driverId);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{rideId}/assign")
    public Ride assignDriver(
            @PathVariable String rideId,
            @RequestParam String driverId) {

        return rideService.assignDriver(rideId, driverId);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/arriving")
    public Ride driverArriving(@PathVariable String rideId) {
        return rideService.driverArriving(rideId);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/start")
    public Ride startRide(@PathVariable String rideId) {
        return rideService.startRide(rideId);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{rideId}/complete")
    public Ride completeRide(
            @PathVariable String rideId,
            @RequestParam Double finalPrice) {

        return rideService.completeRide(rideId, finalPrice);
    }

    @PreAuthorize("hasAnyRole('PASSENGER', 'DRIVER')")
    @PutMapping("/{rideId}/cancel")
    public Ride cancelRide(@PathVariable String rideId) {
        return rideService.cancelRide(rideId);
    }

}
