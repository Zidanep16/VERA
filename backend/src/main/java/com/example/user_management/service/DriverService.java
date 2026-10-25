package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ConflictException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.exception.NotFoundException;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.UserRepository;
import com.example.user_management.security.CurrentUser;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DriverService {

    private final DriverRepository driverRepository;
    private final UserRepository userRepository;

    public DriverService(DriverRepository driverRepository, UserRepository userRepository) {
        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
    }

    // A driver registers THEIR OWN vehicle/profile.
    public Driver createDriver(
            User actor,
            String userId,
            String vehicleMake,
            String vehicleModel,
            String vehicleYear,
            String vehicleColor,
            String registrationNumber,
            String licenseNumber) {

        if (!actor.getId().equals(userId)) {
            throw new ForbiddenException("You can only create a driver profile for your own account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        if (user.getRole() != UserRole.DRIVER) {
            throw new BadRequestException("User must have DRIVER role");
        }
        requireText(vehicleMake, "Vehicle make");
        requireText(vehicleModel, "Vehicle model");
        requireText(vehicleYear, "Vehicle year");
        requireText(vehicleColor, "Vehicle colour");
        requireText(registrationNumber, "Registration number");
        requireText(licenseNumber, "License number");

        if (driverRepository.findByUserId(userId).isPresent()) {
            throw new ConflictException("Driver profile already exists");
        }
        if (driverRepository.existsByRegistrationNumber(registrationNumber)) {
            throw new ConflictException("Registration number already exists");
        }
        if (driverRepository.existsByLicenseNumber(licenseNumber)) {
            throw new ConflictException("License number already exists");
        }

        Driver driver = new Driver();
        driver.setUser(user);
        driver.setVehicleMake(vehicleMake.trim());
        driver.setVehicleModel(vehicleModel.trim());
        driver.setVehicleYear(vehicleYear.trim());
        driver.setVehicleColor(vehicleColor.trim());
        driver.setRegistrationNumber(registrationNumber.trim());
        driver.setLicenseNumber(licenseNumber.trim());
        driver.setStatus(DriverStatus.OFFLINE);
        driver.setRating(5.0);
        driver.setTotalTrips(0);
        driver.setApproved(false);

        return driverRepository.save(driver);
    }

    // Admin only (controller).
    public List<Driver> getAllDrivers() {
        return driverRepository.findAll();
    }

    // The driver themself, or an admin.
    public Driver getDriverById(String driverId, User actor) {
        Driver driver = findDriver(driverId);
        assertOwnerOrAdmin(driver, actor);
        return driver;
    }

    public Driver getDriverByUserId(String userId, User actor) {
        if (!CurrentUser.isAdmin(actor) && !actor.getId().equals(userId)) {
            throw new ForbiddenException("You can only view your own driver profile.");
        }
        return driverRepository.findByUserId(userId)
                .orElseThrow(() -> new NotFoundException("Driver profile not found"));
    }

    public Driver updateDriverStatus(String driverId, DriverStatus status, User actor) {
        Driver driver = findDriver(driverId);
        if (!driver.getUser().getId().equals(actor.getId())) {
            throw new ForbiddenException("You can only change your own status.");
        }
        if (status == null) {
            throw new BadRequestException("Status is required");
        }
        // ON_TRIP is set by the system when a ride is accepted - never by the driver.
        if (status == DriverStatus.ON_TRIP) {
            throw new BadRequestException("You cannot set ON_TRIP manually. It is set when you accept a ride.");
        }
        if (driver.getStatus() == DriverStatus.ON_TRIP) {
            throw new ConflictException("Finish or cancel your current trip before changing status.");
        }

        if (status == DriverStatus.ONLINE) {
            // Backend enforcement: unapproved or unverified drivers cannot go online.
            if (!driver.isApproved()) {
                throw new ForbiddenException(
                        "Your driver profile has not been approved by an admin yet, so you cannot go online.");
            }
            // BOTH flags are required (is_verified AND is_female_verified).
            if (!driver.getUser().meetsVerificationRequirements()) {
                throw new ForbiddenException(
                        "Your identity must be verified by an admin before you can go online.");
            }
        }

        driver.setStatus(status);
        return driverRepository.save(driver);
    }

    public Driver approveDriver(String driverId) {
        Driver driver = findDriver(driverId);
        driver.setApproved(true);
        return driverRepository.save(driver);
    }

    public Driver updateLocation(String driverId, Double latitude, Double longitude, User actor) {
        Driver driver = findDriver(driverId);
        if (!driver.getUser().getId().equals(actor.getId())) {
            throw new ForbiddenException("You can only update your own location.");
        }
        if (latitude == null || latitude < -90 || latitude > 90
                || longitude == null || longitude < -180 || longitude > 180) {
            throw new BadRequestException("Invalid latitude or longitude");
        }
        // Location is only recorded while the driver is working.
        if (driver.getStatus() == DriverStatus.OFFLINE) {
            throw new ConflictException("Go online before sharing your location.");
        }

        driver.setCurrentLatitude(latitude);
        driver.setCurrentLongitude(longitude);
        driver.setLastLocationUpdate(LocalDateTime.now());
        return driverRepository.save(driver);
    }

    // ---- helpers ----

    private Driver findDriver(String driverId) {
        return driverRepository.findById(driverId)
                .orElseThrow(() -> new NotFoundException("Driver not found"));
    }

    private void assertOwnerOrAdmin(Driver driver, User actor) {
        if (!CurrentUser.isAdmin(actor) && !driver.getUser().getId().equals(actor.getId())) {
            throw new ForbiddenException("You can only view your own driver profile.");
        }
    }

    private void requireText(String value, String label) {
        if (value == null || value.trim().isEmpty()) {
            throw new BadRequestException(label + " is required");
        }
    }
}
