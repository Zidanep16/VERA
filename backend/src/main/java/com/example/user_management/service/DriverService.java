package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DriverService {

    private final DriverRepository driverRepository;
    private final UserRepository userRepository;

    public DriverService(DriverRepository driverRepository,
                         UserRepository userRepository) {
        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
    }

    public Driver createDriver(
            String userId,
            String vehicleMake,
            String vehicleModel,
            String vehicleYear,
            String vehicleColor,
            String registrationNumber,
            String licenseNumber) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        if (user.getRole() != UserRole.DRIVER) {
            throw new RuntimeException(
                    "User must have DRIVER role"
            );
        }

        if (driverRepository.findByUserId(userId).isPresent()) {
            throw new RuntimeException(
                    "Driver profile already exists"
            );
        }

        if (driverRepository.existsByRegistrationNumber(
                registrationNumber)) {

            throw new RuntimeException(
                    "Registration number already exists"
            );
        }

        if (driverRepository.existsByLicenseNumber(
                licenseNumber)) {

            throw new RuntimeException(
                    "License number already exists"
            );
        }

        Driver driver = new Driver();

        driver.setUser(user);
        driver.setVehicleMake(vehicleMake);
        driver.setVehicleModel(vehicleModel);
        driver.setVehicleYear(vehicleYear);
        driver.setVehicleColor(vehicleColor);
        driver.setRegistrationNumber(registrationNumber);
        driver.setLicenseNumber(licenseNumber);
        driver.setStatus(DriverStatus.OFFLINE);
        driver.setRating(5.0);
        driver.setTotalTrips(0);
        driver.setApproved(false);

        return driverRepository.save(driver);
    }

    public Driver getDriverById(String driverId) {

        return driverRepository.findById(driverId)
                .orElseThrow(() ->
                        new RuntimeException("Driver not found"));
    }

    public Driver getDriverByUserId(String userId) {

        return driverRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Driver profile not found"));
    }

    public List<Driver> getAllDrivers() {

        return driverRepository.findAll();
    }

    public Driver updateDriverStatus(
            String driverId,
            DriverStatus status) {

        Driver driver = getDriverById(driverId);

        driver.setStatus(status);

        return driverRepository.save(driver);
    }

    public Driver approveDriver(String driverId) {

        Driver driver = getDriverById(driverId);

        driver.setApproved(true);

        return driverRepository.save(driver);
    }

    public Driver updateLocation(
            String driverId,
            Double latitude,
            Double longitude) {

        Driver driver = getDriverById(driverId);

        driver.setCurrentLatitude(latitude);
        driver.setCurrentLongitude(longitude);
        driver.setLastLocationUpdate(
                LocalDateTime.now()
        );

        return driverRepository.save(driver);
    }
}