package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.RideType;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.RideRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RideServiceTest {

    private RideRepository rideRepository;
    private DriverRepository driverRepository;
    private RideService rideService;

    @BeforeEach
    void setUp() {
        rideRepository = mock(RideRepository.class);
        driverRepository = mock(DriverRepository.class);
        rideService = new RideService(rideRepository, driverRepository);
        when(rideRepository.save(any(Ride.class))).thenAnswer(inv -> inv.getArgument(0));
        when(driverRepository.save(any(Driver.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private Ride book(User passenger, String requestedId) {
        return rideService.requestRide(passenger, requestedId,
                "A street", -29.85, 31.02, "B street", -29.80, 31.05,
                RideType.NOW, null, 80.0, 5.0, 12.0);
    }

    @Test
    void unverifiedPassengerCannotBookARide() {
        User passenger = TestData.user("p1", UserRole.PASSENGER, false);
        assertThrows(ForbiddenException.class, () -> book(passenger, "p1"));
    }

    @Test
    void passengerWithOnlyIsVerifiedCannotBook() {
        // isVerified = true but isFemaleVerified = false (inconsistent / legacy record)
        User passenger = TestData.userWithFlags("p1", UserRole.PASSENGER, true, false);
        assertThrows(ForbiddenException.class, () -> book(passenger, "p1"));
    }

    @Test
    void passengerWithOnlyIsFemaleVerifiedCannotBook() {
        User passenger = TestData.userWithFlags("p1", UserRole.PASSENGER, false, true);
        assertThrows(ForbiddenException.class, () -> book(passenger, "p1"));
    }

    @Test
    void passengerWithBothFlagsBooksAPendingRide() {
        User passenger = TestData.userWithFlags("p1", UserRole.PASSENGER, true, true);
        assertEquals(RideStatus.PENDING, book(passenger, "p1").getStatus());
    }

    @Test
    void verifiedPassengerBooksAPendingRide() {
        User passenger = TestData.user("p1", UserRole.PASSENGER, true);
        Ride ride = book(passenger, "p1");
        assertEquals(RideStatus.PENDING, ride.getStatus());
        assertEquals("p1", ride.getPassenger().getId());
    }

    @Test
    void passengerCannotBookForSomeoneElse() {
        User passenger = TestData.user("p1", UserRole.PASSENGER, true);
        assertThrows(ForbiddenException.class, () -> book(passenger, "someone-else"));
    }

    @Test
    void passengerCannotReadAnotherPassengersRide() {
        User owner = TestData.user("p1", UserRole.PASSENGER, true);
        User stranger = TestData.user("p2", UserRole.PASSENGER, true);
        Ride ride = new Ride();
        ride.setId("r1");
        ride.setPassenger(owner);
        when(rideRepository.findById("r1")).thenReturn(Optional.of(ride));

        assertThrows(ForbiddenException.class, () -> rideService.getRideById("r1", stranger));
        assertEquals("r1", rideService.getRideById("r1", owner).getId());
    }

    @Test
    void unapprovedDriverCannotAcceptARide() {
        User driverUser = TestData.user("d1", UserRole.DRIVER, true);
        Driver driver = TestData.driver("dr1", driverUser, false, DriverStatus.ONLINE);
        when(driverRepository.findById("dr1")).thenReturn(Optional.of(driver));

        assertThrows(ForbiddenException.class, () -> rideService.acceptRide("r1", "dr1", driverUser));
    }

    @Test
    void unverifiedDriverCannotAcceptARide() {
        User driverUser = TestData.user("d1", UserRole.DRIVER, false);
        Driver driver = TestData.driver("dr1", driverUser, true, DriverStatus.ONLINE);
        when(driverRepository.findById("dr1")).thenReturn(Optional.of(driver));

        assertThrows(ForbiddenException.class, () -> rideService.acceptRide("r1", "dr1", driverUser));
    }

    @Test
    void driverWithOnlyIsVerifiedCannotAcceptARide() {
        User driverUser = TestData.userWithFlags("d1", UserRole.DRIVER, true, false);
        Driver driver = TestData.driver("dr1", driverUser, true, DriverStatus.ONLINE);
        when(driverRepository.findById("dr1")).thenReturn(Optional.of(driver));

        assertThrows(ForbiddenException.class, () -> rideService.acceptRide("r1", "dr1", driverUser));
    }

    @Test
    void driverWithOnlyIsFemaleVerifiedCannotAcceptARide() {
        User driverUser = TestData.userWithFlags("d1", UserRole.DRIVER, false, true);
        Driver driver = TestData.driver("dr1", driverUser, true, DriverStatus.ONLINE);
        when(driverRepository.findById("dr1")).thenReturn(Optional.of(driver));

        assertThrows(ForbiddenException.class, () -> rideService.acceptRide("r1", "dr1", driverUser));
    }

    @Test
    void driverCannotAcceptUsingAnotherDriversProfile() {
        User me = TestData.user("d1", UserRole.DRIVER, true);
        User other = TestData.user("d2", UserRole.DRIVER, true);
        Driver otherDriver = TestData.driver("dr2", other, true, DriverStatus.ONLINE);
        when(driverRepository.findById("dr2")).thenReturn(Optional.of(otherDriver));

        assertThrows(ForbiddenException.class, () -> rideService.acceptRide("r1", "dr2", me));
    }

    @Test
    void approvedVerifiedOnlineDriverAcceptsAndGoesOnTrip() {
        User passenger = TestData.user("p1", UserRole.PASSENGER, true);
        User driverUser = TestData.user("d1", UserRole.DRIVER, true);
        Driver driver = TestData.driver("dr1", driverUser, true, DriverStatus.ONLINE);
        Ride ride = new Ride();
        ride.setId("r1");
        ride.setPassenger(passenger);
        ride.setStatus(RideStatus.PENDING);
        when(driverRepository.findById("dr1")).thenReturn(Optional.of(driver));
        when(rideRepository.findByIdForUpdate("r1")).thenReturn(Optional.of(ride));

        Ride accepted = rideService.acceptRide("r1", "dr1", driverUser);

        assertEquals(RideStatus.ACCEPTED, accepted.getStatus());
        assertEquals(DriverStatus.ON_TRIP, driver.getStatus());
    }

    @Test
    void anotherDriverCannotStartMyRide() {
        User passenger = TestData.user("p1", UserRole.PASSENGER, true);
        User assigned = TestData.user("d1", UserRole.DRIVER, true);
        User intruder = TestData.user("d2", UserRole.DRIVER, true);
        Ride ride = new Ride();
        ride.setId("r1");
        ride.setPassenger(passenger);
        ride.setDriver(TestData.driver("dr1", assigned, true, DriverStatus.ON_TRIP));
        ride.setStatus(RideStatus.ACCEPTED);
        when(rideRepository.findById("r1")).thenReturn(Optional.of(ride));

        assertThrows(ForbiddenException.class, () -> rideService.startRide("r1", intruder));
    }
}
