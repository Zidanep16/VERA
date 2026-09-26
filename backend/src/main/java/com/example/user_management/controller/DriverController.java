package com.example.user_management.controller;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.service.DriverService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {

    private final DriverService driverService;

    public DriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PostMapping
    public ResponseEntity<Driver> createDriver(
            @RequestParam String userId,
            @RequestParam String vehicleMake,
            @RequestParam String vehicleModel,
            @RequestParam String vehicleYear,
            @RequestParam String vehicleColor,
            @RequestParam String registrationNumber,
            @RequestParam String licenseNumber) {

        Driver driver = driverService.createDriver(
                userId,
                vehicleMake,
                vehicleModel,
                vehicleYear,
                vehicleColor,
                registrationNumber,
                licenseNumber
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(driver);
    }

    @GetMapping
    public List<Driver> getAllDrivers() {
        return driverService.getAllDrivers();
    }

    @GetMapping("/{driverId}")
    public Driver getDriverById(
            @PathVariable String driverId) {

        return driverService.getDriverById(driverId);
    }

    @GetMapping("/user/{userId}")
    public Driver getDriverByUserId(
            @PathVariable String userId) {

        return driverService.getDriverByUserId(userId);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{driverId}/status")
    public Driver updateDriverStatus(
            @PathVariable String driverId,
            @RequestParam DriverStatus status) {

        return driverService.updateDriverStatus(
                driverId,
                status
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{driverId}/approve")
    public Driver approveDriver(
            @PathVariable String driverId) {

        return driverService.approveDriver(driverId);
    }

    @PreAuthorize("hasRole('DRIVER')")
    @PutMapping("/{driverId}/location")
    public Driver updateLocation(
            @PathVariable String driverId,
            @RequestParam Double latitude,
            @RequestParam Double longitude) {

        return driverService.updateLocation(
                driverId,
                latitude,
                longitude
        );
    }
}