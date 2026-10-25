package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.entity.VerificationStatus;

/** Small builders shared by the unit tests. */
final class TestData {

    private TestData() {
    }

    static User user(String id, UserRole role, boolean verified) {
        User u = new User();
        u.setId(id);
        u.setEmail(id + "@example.com");
        u.setFullName("Test " + id);
        u.setRole(role);
        u.setVerified(verified);
        u.setFemaleVerified(verified);
        u.setVerificationStatus(verified ? VerificationStatus.VERIFIED : VerificationStatus.NOT_SUBMITTED);
        return u;
    }

    /**
     * A user whose two verification flags are set INDEPENDENTLY - used to test
     * inconsistent / half-verified (e.g. legacy) records.
     */
    static User userWithFlags(String id, UserRole role, boolean verified, boolean femaleVerified) {
        User u = user(id, role, false);
        u.setVerified(verified);
        u.setFemaleVerified(femaleVerified);
        u.setVerificationStatus(verified && femaleVerified
                ? VerificationStatus.VERIFIED : VerificationStatus.NOT_SUBMITTED);
        return u;
    }

    static Driver driver(String id, User user, boolean approved, DriverStatus status) {
        Driver d = new Driver();
        d.setId(id);
        d.setUser(user);
        d.setApproved(approved);
        d.setStatus(status);
        d.setTotalTrips(0);
        return d;
    }
}
