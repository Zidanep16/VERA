package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DriverServiceTest {

    private DriverRepository driverRepository;
    private DriverService driverService;

    @BeforeEach
    void setUp() {
        driverRepository = mock(DriverRepository.class);
        driverService = new DriverService(driverRepository, mock(UserRepository.class));
        when(driverRepository.save(any(Driver.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private Driver stored(User user, boolean approved, DriverStatus status) {
        Driver d = TestData.driver("dr1", user, approved, status);
        when(driverRepository.findById("dr1")).thenReturn(Optional.of(d));
        return d;
    }

    @Test
    void unapprovedDriverCannotGoOnline() {
        User u = TestData.user("d1", UserRole.DRIVER, true);
        stored(u, false, DriverStatus.OFFLINE);
        assertThrows(ForbiddenException.class,
                () -> driverService.updateDriverStatus("dr1", DriverStatus.ONLINE, u));
    }

    @Test
    void unverifiedDriverCannotGoOnline() {
        User u = TestData.user("d1", UserRole.DRIVER, false);
        stored(u, true, DriverStatus.OFFLINE);
        assertThrows(ForbiddenException.class,
                () -> driverService.updateDriverStatus("dr1", DriverStatus.ONLINE, u));
    }

    @Test
    void driverWithOnlyIsVerifiedCannotGoOnline() {
        User u = TestData.userWithFlags("d1", UserRole.DRIVER, true, false);
        stored(u, true, DriverStatus.OFFLINE);
        assertThrows(ForbiddenException.class,
                () -> driverService.updateDriverStatus("dr1", DriverStatus.ONLINE, u));
    }

    @Test
    void driverWithOnlyIsFemaleVerifiedCannotGoOnline() {
        User u = TestData.userWithFlags("d1", UserRole.DRIVER, false, true);
        stored(u, true, DriverStatus.OFFLINE);
        assertThrows(ForbiddenException.class,
                () -> driverService.updateDriverStatus("dr1", DriverStatus.ONLINE, u));
    }

    @Test
    void halfVerifiedDriverCanStillGoOffline() {
        // Going OFFLINE is always allowed - only ONLINE needs the full verification.
        User u = TestData.userWithFlags("d1", UserRole.DRIVER, true, false);
        stored(u, true, DriverStatus.OFFLINE);
        Driver d = driverService.updateDriverStatus("dr1", DriverStatus.OFFLINE, u);
        assertEquals(DriverStatus.OFFLINE, d.getStatus());
    }

    @Test
    void approvedAndVerifiedDriverCanGoOnline() {
        User u = TestData.user("d1", UserRole.DRIVER, true);
        stored(u, true, DriverStatus.OFFLINE);
        Driver d = driverService.updateDriverStatus("dr1", DriverStatus.ONLINE, u);
        assertEquals(DriverStatus.ONLINE, d.getStatus());
    }

    @Test
    void anotherDriverCannotChangeMyStatusOrLocation() {
        User owner = TestData.user("d1", UserRole.DRIVER, true);
        User intruder = TestData.user("d2", UserRole.DRIVER, true);
        stored(owner, true, DriverStatus.ONLINE);
        assertThrows(ForbiddenException.class,
                () -> driverService.updateDriverStatus("dr1", DriverStatus.OFFLINE, intruder));
        assertThrows(ForbiddenException.class,
                () -> driverService.updateLocation("dr1", -29.8, 31.0, intruder));
    }

    @Test
    void driverCannotSetOnTripManually() {
        User u = TestData.user("d1", UserRole.DRIVER, true);
        stored(u, true, DriverStatus.ONLINE);
        assertThrows(BadRequestException.class,
                () -> driverService.updateDriverStatus("dr1", DriverStatus.ON_TRIP, u));
    }

    @Test
    void ownerLocationUpdateIsStored() {
        User u = TestData.user("d1", UserRole.DRIVER, true);
        stored(u, true, DriverStatus.ONLINE);
        Driver d = driverService.updateLocation("dr1", -29.85, 31.02, u);
        assertEquals(-29.85, d.getCurrentLatitude());
        assertEquals(31.02, d.getCurrentLongitude());
    }

    @Test
    void invalidCoordinatesAreRejected() {
        User u = TestData.user("d1", UserRole.DRIVER, true);
        stored(u, true, DriverStatus.ONLINE);
        assertThrows(BadRequestException.class, () -> driverService.updateLocation("dr1", 123.0, 31.0, u));
    }
}
