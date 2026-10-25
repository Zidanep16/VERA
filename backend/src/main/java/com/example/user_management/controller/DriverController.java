package com.example.user_management.controller;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.security.CurrentUser;
import com.example.user_management.service.DriverService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {

    private final DriverService driverService;
    private final CurrentUser currentUser;

    public DriverController(DriverService driverService, CurrentUser currentUser) {
        this.driverService = driverService;
        this.currentUser = currentUser;
    }

    // userId must be YOUR OWN user id.
    @PreAuthorize("hasRole('DRIVER')")
    @PostMapping
    public ResponseEntity<Driver> createDriver(
            Authentication authentication,
            @RequestParam String userId,
            @RequestParam String vehicleMake,
            @RequestParam String vehicleModel,
            @RequestParam String vehicleYear,
            @RequestParam String vehicleColor,
            @RequestParam String registrationNumber,
            @RequestParam String licenseNumber) {

        User actor = currentUser.require(authentication);
        Driver driver = driverService.createDriver(
                actor, userId, vehicleMake, vehicleModel, vehicleYear,
                vehicleColor, registrationNumber, licenseNumber);
        return ResponseEntity.status(HttpStatus.CREATED).body(driver);
    }

    // Admin only (used by the admin approval list).
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public List<Driver> getAllDrivers() {
        return driverService.getAllDrivers();
    }

    // The driver themself, or an admin.
    @GetMapping("/{driverId}")
    public Driver getDriverById(Authentication authentication, @PathVariable String driverId) {
        return driverService.getDriverById(driverId, currentUser.require(authentication));
    }

    @GetMapping("/user/{userId}")
    public Driver getDriverByUserId(Authentication authentication, @PathVariable String userId) {
        return driverService.getDriverByUserId(userId, currentUser.require(authentication));
    }

    // Only the driver who owns this profile; going ONLINE needs approval + verification.
    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{driverId}/status")
    public Driver updateDriverStatus(Authentication authentication,
                                     @PathVariable String driverId,
                                     @RequestParam DriverStatus status) {
        return driverService.updateDriverStatus(driverId, status, currentUser.require(authentication));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{driverId}/approve")
    public Driver approveDriver(@PathVariable String driverId) {
        return driverService.approveDriver(driverId);
    }

    // Only the driver who owns this profile.
    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{driverId}/location")
    public Driver updateLocation(Authentication authentication,
                                 @PathVariable String driverId,
                                 @RequestParam Double latitude,
                                 @RequestParam Double longitude) {
        return driverService.updateLocation(driverId, latitude, longitude, currentUser.require(authentication));
    }
}
