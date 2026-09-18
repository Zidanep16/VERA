package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.RideType;
import com.example.user_management.entity.User;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class RideService {

    private final RideRepository rideRepository;
    private final UserRepository userRepository;
    private final DriverRepository driverRepository;

    public RideService(
            RideRepository rideRepository,
            UserRepository userRepository,
            DriverRepository driverRepository) {

        this.rideRepository = rideRepository;
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
    }

    public Ride requestRide(
            String passengerId,
            String pickupAddress,
            Double pickupLatitude,
            Double pickupLongitude,
            String dropoffAddress,
            Double dropoffLatitude,
            Double dropoffLongitude,
            RideType rideType,
            LocalDateTime scheduledTime,
            Double estimatedPrice,
            Double distanceKm,
            Double durationMinutes) {

        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new RuntimeException("Passenger not found"));

        Ride ride = new Ride();

        ride.setPassenger(passenger);
        ride.setPickupAddress(pickupAddress);
        ride.setPickupLatitude(pickupLatitude);
        ride.setPickupLongitude(pickupLongitude);
        ride.setDropoffAddress(dropoffAddress);
        ride.setDropoffLatitude(dropoffLatitude);
        ride.setDropoffLongitude(dropoffLongitude);

        ride.setRideType(
                rideType != null ? rideType : RideType.NOW
        );

        ride.setScheduledTime(scheduledTime);
        ride.setEstimatedPrice(estimatedPrice);
        ride.setDistanceKm(distanceKm);
        ride.setDurationMinutes(durationMinutes);
        ride.setStatus(RideStatus.PENDING);
        ride.setCreatedAt(LocalDateTime.now());

        return rideRepository.save(ride);
    }

    public Ride getRideById(String rideId) {

        return rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));
    }

    public List<Ride> getAllRides() {

        return rideRepository.findAll();
    }

    public List<Ride> getPassengerRides(String passengerId) {

        return rideRepository.findByPassengerId(passengerId);
    }

    public List<Ride> getDriverRides(String driverId) {

        return rideRepository.findByDriverId(driverId);
    }

    public List<Ride> getRidesByStatus(RideStatus status) {

        return rideRepository.findByStatus(status);
    }

    public Ride assignDriver(String rideId, String driverId) {

        Ride ride = getRideById(rideId);

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new RuntimeException("Driver not found"));

        if (!driver.isApproved()) {
            throw new RuntimeException("Driver is not approved");
        }

        if (driver.getStatus() != DriverStatus.ONLINE) {
            throw new RuntimeException("Driver is not online");
        }

        if (ride.getStatus() != RideStatus.PENDING) {
            throw new RuntimeException("Ride is not available for assignment");
        }

        ride.setDriver(driver);
        ride.setStatus(RideStatus.ACCEPTED);
        ride.setAcceptedAt(LocalDateTime.now());

        return rideRepository.save(ride);
    }

    public Ride acceptRide(String rideId, String driverId) {

        Ride ride = getRideById(rideId);

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new RuntimeException("Driver not found"));

        if (ride.getStatus() != RideStatus.PENDING) {
            throw new RuntimeException("Ride is no longer available");
        }

        ride.setDriver(driver);
        ride.setStatus(RideStatus.ACCEPTED);
        ride.setAcceptedAt(LocalDateTime.now());

        driver.setStatus(DriverStatus.ON_TRIP);
        driverRepository.save(driver);

        return rideRepository.save(ride);
    }

    public Ride startRide(String rideId) {

        Ride ride = getRideById(rideId);

        if (ride.getStatus() != RideStatus.ACCEPTED &&
                ride.getStatus() != RideStatus.DRIVER_ARRIVING) {

            throw new RuntimeException(
                    "Ride cannot be started in its current status"
            );
        }

        ride.setStatus(RideStatus.IN_PROGRESS);
        ride.setStartedAt(LocalDateTime.now());

        return rideRepository.save(ride);
    }

    public Ride completeRide(String rideId, Double finalPrice) {

        Ride ride = getRideById(rideId);

        if (ride.getStatus() != RideStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Only rides in progress can be completed"
            );
        }

        ride.setStatus(RideStatus.COMPLETED);
        ride.setFinalPrice(finalPrice);
        ride.setCompletedAt(LocalDateTime.now());

        if (ride.getDriver() != null) {
            Driver driver = ride.getDriver();

            driver.setStatus(DriverStatus.OFFLINE);
            driver.setTotalTrips(driver.getTotalTrips() + 1);

            driverRepository.save(driver);
        }

        return rideRepository.save(ride);
    }

    public Ride cancelRide(String rideId) {

        Ride ride = getRideById(rideId);

        if (ride.getStatus() == RideStatus.COMPLETED ||
                ride.getStatus() == RideStatus.CANCELLED) {

            throw new RuntimeException(
                    "Ride cannot be cancelled"
            );
        }

        ride.setStatus(RideStatus.CANCELLED);
        ride.setCancelledAt(LocalDateTime.now());

        if (ride.getDriver() != null) {
            Driver driver = ride.getDriver();

            driver.setStatus(DriverStatus.OFFLINE);

            driverRepository.save(driver);
        }

        return rideRepository.save(ride);
    }
}
