package com.example.user_management.service;
import com.example.user_management.exception.InvalidRideException;
import com.example.user_management.exception.RideNotFoundException;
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
                .orElseThrow(() -> new InvalidRideException("Passenger not found"));

        if (pickupAddress == null || pickupAddress.trim().isEmpty()) {
            throw new InvalidRideException("Pickup address is required");
        }

        if (dropoffAddress == null || dropoffAddress.trim().isEmpty()) {
            throw new InvalidRideException("Drop-off address is required");
        }

        if (pickupLatitude == null || pickupLatitude < -90 || pickupLatitude > 90) {
            throw new InvalidRideException("Invalid pickup latitude");
        }

        if (pickupLongitude == null || pickupLongitude < -180 || pickupLongitude > 180) {
            throw new InvalidRideException("Invalid pickup longitude");
        }

        if (dropoffLatitude == null || dropoffLatitude < -90 || dropoffLatitude > 90) {
            throw new InvalidRideException("Invalid drop-off latitude");
        }

        if (dropoffLongitude == null || dropoffLongitude < -180 || dropoffLongitude > 180) {
            throw new InvalidRideException("Invalid drop-off longitude");
        }

        if (estimatedPrice != null && estimatedPrice < 0) {
            throw new InvalidRideException("Estimated price cannot be negative");
        }

        if (distanceKm != null && distanceKm < 0) {
            throw new InvalidRideException("Distance cannot be negative");
        }

        if (durationMinutes != null && durationMinutes < 0) {
            throw new InvalidRideException("Duration cannot be negative");
        }

        if (rideType == RideType.SCHEDULED && scheduledTime == null) {
            throw new InvalidRideException(
                    "Scheduled time is required for a scheduled ride"
            );
        }

        if (rideType == RideType.SCHEDULED &&
                scheduledTime != null &&
                scheduledTime.isBefore(LocalDateTime.now())) {

            throw new InvalidRideException(
                    "Scheduled time cannot be in the past"
            );
        }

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
                .orElseThrow(() -> new RideNotFoundException("Ride not found"));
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
                .orElseThrow(() -> new InvalidRideException("Driver not found"));

        if (!driver.isApproved()) {
            throw new InvalidRideException("Driver is not approved");
        }

        if (driver.getStatus() != DriverStatus.ONLINE) {
            throw new InvalidRideException("Driver is not online");
        }

        if (ride.getStatus() != RideStatus.PENDING) {
            throw new InvalidRideException(
                    "Ride is not available for assignment"
            );
        }

        ride.setDriver(driver);
        ride.setStatus(RideStatus.ACCEPTED);
        ride.setAcceptedAt(LocalDateTime.now());

        return rideRepository.save(ride);
    }

    public Ride acceptRide(String rideId, String driverId) {

        Ride ride = getRideById(rideId);

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new InvalidRideException("Driver not found"));

        if (!driver.isApproved()) {
            throw new InvalidRideException("Driver is not approved");
        }

        if (driver.getStatus() != DriverStatus.ONLINE) {
            throw new InvalidRideException("Driver is not online");
        }

        if (ride.getStatus() != RideStatus.PENDING) {
            throw new InvalidRideException("Ride is no longer available");
        }

        ride.setDriver(driver);
        ride.setStatus(RideStatus.ACCEPTED);
        ride.setAcceptedAt(LocalDateTime.now());

        driver.setStatus(DriverStatus.ON_TRIP);
        driverRepository.save(driver);

        return rideRepository.save(ride);
    }

    public Ride driverArriving(String rideId) {

        Ride ride = getRideById(rideId);

        if (ride.getDriver() == null) {
            throw new InvalidRideException(
                    "A driver must be assigned before arriving"
            );
        }

        if (ride.getStatus() != RideStatus.ACCEPTED) {
            throw new InvalidRideException(
                    "Ride must be accepted before driver can arrive"
            );
        }

        ride.setStatus(RideStatus.DRIVER_ARRIVING);

        return rideRepository.save(ride);
    }

    public Ride startRide(String rideId) {

        Ride ride = getRideById(rideId);

        if (ride.getDriver() == null) {
            throw new InvalidRideException(
                    "A driver must be assigned before the ride can start"
            );
        }

        if (ride.getStatus() != RideStatus.ACCEPTED &&
                ride.getStatus() != RideStatus.DRIVER_ARRIVING) {

            throw new InvalidRideException(
                    "Ride cannot be started in its current status"
            );
        }

        ride.setStatus(RideStatus.IN_PROGRESS);
        ride.setStartedAt(LocalDateTime.now());

        return rideRepository.save(ride);
    }

    public Ride completeRide(String rideId, Double finalPrice) {

        Ride ride = getRideById(rideId);

        if (ride.getDriver() == null) {
            throw new InvalidRideException(
                    "A driver must be assigned before the ride can be completed"
            );
        }

        if (ride.getStatus() != RideStatus.IN_PROGRESS) {
            throw new InvalidRideException(
                    "Only rides in progress can be completed"
            );
        }

        if (finalPrice == null || finalPrice < 0) {
            throw new InvalidRideException(
                    "Final price must be zero or greater"
            );
        }

        ride.setStatus(RideStatus.COMPLETED);
        ride.setFinalPrice(finalPrice);
        ride.setCompletedAt(LocalDateTime.now());

        Driver driver = ride.getDriver();

        driver.setStatus(DriverStatus.OFFLINE);
        driver.setTotalTrips(driver.getTotalTrips() + 1);

        driverRepository.save(driver);

        return rideRepository.save(ride);
    }

    public Ride cancelRide(String rideId) {

        Ride ride = getRideById(rideId);

        if (ride.getStatus() == RideStatus.COMPLETED ||
                ride.getStatus() == RideStatus.CANCELLED) {

            throw new InvalidRideException(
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
