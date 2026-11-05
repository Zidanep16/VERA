package com.example.user_management.service;

import com.example.user_management.dto.PendingRideResponse;
import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.RideType;
import com.example.user_management.entity.User;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.exception.InvalidRideException;
import com.example.user_management.exception.RideNotFoundException;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Ride lifecycle. Every method that changes or reads a single ride receives the
 * logged-in user (the "actor") and checks that the actor is allowed to touch THAT
 * ride - being logged in with the right role is not enough.
 *
 *  - passenger: only their own rides
 *  - driver: only rides assigned to them (or PENDING requests, via a trimmed list)
 *  - admin: everything
 */
@Service
public class RideService {

    private final RideRepository rideRepository;
    private final DriverRepository driverRepository;

    public RideService(RideRepository rideRepository, DriverRepository driverRepository) {
        this.rideRepository = rideRepository;
        this.driverRepository = driverRepository;
    }

    // ------------------------------------------------------------------
    // Booking
    // ------------------------------------------------------------------

    public Ride requestRide(
            User passenger,
            String requestedPassengerId,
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

        // The booking is always made for the logged-in passenger.
        if (requestedPassengerId != null && !requestedPassengerId.equals(passenger.getId())) {
            throw new ForbiddenException("You can only book rides for your own account.");
        }

        // Backend enforcement of the verification rule (not just hidden buttons).
        // BOTH flags are required (is_verified AND is_female_verified).
        if (!passenger.meetsVerificationRequirements()) {
            throw new ForbiddenException(
                    "Your identity must be verified by an admin before you can book a ride. "
                            + "Please submit your ID photo and selfie on the verification page.");
        }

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
            throw new InvalidRideException("Scheduled time is required for a scheduled ride");
        }
        if (rideType == RideType.SCHEDULED
                && scheduledTime != null
                && scheduledTime.isBefore(LocalDateTime.now())) {
            throw new InvalidRideException("Scheduled time cannot be in the past");
        }

        Ride ride = new Ride();
        ride.setPassenger(passenger);
        ride.setPickupAddress(pickupAddress);
        ride.setPickupLatitude(pickupLatitude);
        ride.setPickupLongitude(pickupLongitude);
        ride.setDropoffAddress(dropoffAddress);
        ride.setDropoffLatitude(dropoffLatitude);
        ride.setDropoffLongitude(dropoffLongitude);
        ride.setRideType(rideType != null ? rideType : RideType.NOW);
        ride.setScheduledTime(scheduledTime);
        ride.setEstimatedPrice(estimatedPrice);
        ride.setDistanceKm(distanceKm);
        ride.setDurationMinutes(durationMinutes);
        ride.setStatus(RideStatus.PENDING);
        ride.setCreatedAt(LocalDateTime.now());

        return rideRepository.save(ride);
    }

    // ------------------------------------------------------------------
    // Reading
    // ------------------------------------------------------------------

    public Ride getRideById(String rideId, User actor) {
        Ride ride = findRide(rideId);
        assertParticipantOrAdmin(ride, actor);
        return ride;
    }

    public List<Ride> getAllRides() {
        return rideRepository.findAll();
    }

    public List<Ride> getPassengerRides(String passengerId, User actor) {
        if (!CurrentUser.isAdmin(actor) && !actor.getId().equals(passengerId)) {
            throw new ForbiddenException("You can only view your own rides.");
        }
        return rideRepository.findByPassengerId(passengerId);
    }

    public List<Ride> getDriverRides(String driverId, User actor) {
        if (!CurrentUser.isAdmin(actor)) {
            Driver driver = driverRepository.findById(driverId).orElse(null);
            if (driver == null || !driver.getUser().getId().equals(actor.getId())) {
                throw new ForbiddenException("You can only view your own rides.");
            }
        }
        return rideRepository.findByDriverId(driverId);
    }

    /** Admin: any status, full detail. */
    public List<Ride> getRidesByStatus(RideStatus status) {
        return rideRepository.findByStatus(status);
    }

    /** Driver: only PENDING requests, trimmed, and only for an approved + verified driver. */
    public List<PendingRideResponse> getPendingRidesForDriver(User actor) {
        Driver driver = driverRepository.findByUserId(actor.getId())
                .orElseThrow(() -> new ForbiddenException(
                        "Complete your driver registration before viewing ride requests."));
        assertDriverMayWork(driver);
        return rideRepository.findByStatus(RideStatus.PENDING)
                .stream()
                .map(PendingRideResponse::from)
                .toList();
    }

    // ------------------------------------------------------------------
    // Driver actions
    // ------------------------------------------------------------------

    @Transactional
    public Ride assignDriver(String rideId, String driverId) {
        Ride ride = rideRepository.findByIdForUpdate(rideId)
                .orElseThrow(() -> new RideNotFoundException("Ride not found"));
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new InvalidRideException("Driver not found"));

        assertDriverMayWork(driver);
        if (driver.getStatus() != DriverStatus.ONLINE) {
            throw new InvalidRideException("Driver is not online");
        }
        if (ride.getStatus() != RideStatus.PENDING) {
            throw new InvalidRideException("Ride is not available for assignment");
        }

        ride.setDriver(driver);
        ride.setStatus(RideStatus.ACCEPTED);
        ride.setAcceptedAt(LocalDateTime.now());
        driver.setStatus(DriverStatus.ON_TRIP);
        driverRepository.save(driver);
        return rideRepository.save(ride);
    }

    @Transactional
    public Ride acceptRide(String rideId, String driverId, User actor) {
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new InvalidRideException("Driver not found"));

        // A driver can only accept rides for THEIR OWN driver profile.
        if (!driver.getUser().getId().equals(actor.getId())) {
            throw new ForbiddenException("You can only accept rides for your own driver profile.");
        }
        assertDriverMayWork(driver);
        if (driver.getStatus() != DriverStatus.ONLINE) {
            throw new InvalidRideException("Driver is not online");
        }

        // Row lock: if two drivers press Accept together, the second one sees
        // the ride is already ACCEPTED and gets "no longer available".
        Ride ride = rideRepository.findByIdForUpdate(rideId)
                .orElseThrow(() -> new RideNotFoundException("Ride not found"));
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

    @Transactional
    public Ride driverArriving(String rideId, User actor) {
        Ride ride = findRide(rideId);
        assertAssignedDriver(ride, actor);
        if (ride.getStatus() != RideStatus.ACCEPTED) {
            throw new InvalidRideException("Ride must be accepted before driver can arrive");
        }
        ride.setStatus(RideStatus.DRIVER_ARRIVING);
        return rideRepository.save(ride);
    }

    @Transactional
    public Ride startRide(String rideId, User actor) {
        Ride ride = findRide(rideId);
        assertAssignedDriver(ride, actor);
        if (ride.getStatus() != RideStatus.ACCEPTED
                && ride.getStatus() != RideStatus.DRIVER_ARRIVING) {
            throw new InvalidRideException("Ride cannot be started in its current status");
        }
        ride.setStatus(RideStatus.IN_PROGRESS);
        ride.setStartedAt(LocalDateTime.now());
        return rideRepository.save(ride);
    }

    @Transactional
    public Ride completeRide(String rideId, Double finalPrice, User actor) {
        Ride ride = findRide(rideId);
        assertAssignedDriver(ride, actor);
        if (ride.getStatus() != RideStatus.IN_PROGRESS) {
            throw new InvalidRideException("Only rides in progress can be completed");
        }
        if (finalPrice == null || finalPrice < 0) {
            throw new InvalidRideException("Final price must be zero or greater");
        }

        ride.setStatus(RideStatus.COMPLETED);
        ride.setFinalPrice(finalPrice);
        ride.setCompletedAt(LocalDateTime.now());

        Driver driver = ride.getDriver();
        // ONLINE, not OFFLINE - the driver just finished a trip and is available
        // for the next ride, not logged out.
        driver.setStatus(DriverStatus.ONLINE);
        driver.setTotalTrips((driver.getTotalTrips() == null ? 0 : driver.getTotalTrips()) + 1);
        driverRepository.save(driver);

        return rideRepository.save(ride);
    }

    @Transactional
    public Ride cancelRide(String rideId, User actor) {
        Ride ride = findRide(rideId);
        assertParticipantOrAdmin(ride, actor);

        if (ride.getStatus() == RideStatus.COMPLETED || ride.getStatus() == RideStatus.CANCELLED) {
            throw new InvalidRideException("Ride cannot be cancelled");
        }

        ride.setStatus(RideStatus.CANCELLED);
        ride.setCancelledAt(LocalDateTime.now());

        if (ride.getDriver() != null) {
            Driver driver = ride.getDriver();
            // A cancelled ride shouldn't log the driver out, but it also must not
            // flip an OFFLINE driver back online.
            if (driver.getStatus() == DriverStatus.ON_TRIP) {
                driver.setStatus(DriverStatus.ONLINE);
                driverRepository.save(driver);
            }
        }
        return rideRepository.save(ride);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private Ride findRide(String rideId) {
        return rideRepository.findById(rideId)
                .orElseThrow(() -> new RideNotFoundException("Ride not found"));
    }

    /** Driver must be admin-approved AND have a fully verified identity (both flags). */
    private void assertDriverMayWork(Driver driver) {
        if (!driver.isApproved()) {
            throw new ForbiddenException("Your driver profile has not been approved by an admin yet.");
        }
        // BOTH flags are required (is_verified AND is_female_verified).
        if (!driver.getUser().meetsVerificationRequirements()) {
            throw new ForbiddenException("Your identity must be verified by an admin first.");
        }
    }

    private void assertAssignedDriver(Ride ride, User actor) {
        Driver driver = ride.getDriver();
        if (driver == null) {
            throw new InvalidRideException("A driver must be assigned to this ride first");
        }
        if (!driver.getUser().getId().equals(actor.getId())) {
            throw new ForbiddenException("This ride is not assigned to you.");
        }
    }

    private void assertParticipantOrAdmin(Ride ride, User actor) {
        if (CurrentUser.isAdmin(actor)) {
            return;
        }
        boolean isPassenger = ride.getPassenger() != null
                && ride.getPassenger().getId().equals(actor.getId());
        boolean isDriver = ride.getDriver() != null
                && ride.getDriver().getUser().getId().equals(actor.getId());
        if (!isPassenger && !isDriver) {
            throw new ForbiddenException("You are not part of this ride.");
        }
    }
}
