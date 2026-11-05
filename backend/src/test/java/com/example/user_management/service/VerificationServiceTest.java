package com.example.user_management.service;

import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.entity.VerificationStatus;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ConflictException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class VerificationServiceTest {

    private UserRepository userRepository;
    private DriverRepository driverRepository;
    private VerificationService service;
    private User admin;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        driverRepository = mock(DriverRepository.class);
        service = new VerificationService(userRepository, driverRepository,
                mock(VerificationStorageService.class));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(driverRepository.findByUserId(any(String.class))).thenReturn(Optional.empty());
        admin = TestData.user("admin1", UserRole.ADMIN, true);
    }

    private User pendingUser() {
        User u = TestData.user("u1", UserRole.PASSENGER, false);
        u.setVerificationStatus(VerificationStatus.PENDING);
        when(userRepository.findById("u1")).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    void approvingAPendingSubmissionVerifiesTheUser() {
        User u = pendingUser();
        service.review("u1", admin, true, null);
        assertEquals(VerificationStatus.VERIFIED, u.getVerificationStatus());
        assertTrue(u.isVerified());
        assertTrue(u.isFemaleVerified());
        assertEquals("admin1", u.getVerificationReviewedBy());
    }

    @Test
    void rejectingAPreviouslyApprovedUserRevokesVerification() {
        User u = TestData.user("u1", UserRole.PASSENGER, true);
        when(userRepository.findById("u1")).thenReturn(Optional.of(u));

        service.review("u1", admin, false, "Photo does not match");

        assertEquals(VerificationStatus.REJECTED, u.getVerificationStatus());
        assertFalse(u.isVerified());
        assertFalse(u.isFemaleVerified());
        assertEquals("Photo does not match", u.getVerificationRejectionReason());
    }

    @Test
    void rejectingAVerifiedDriverForcesThemOffline() {
        User u = TestData.user("u1", UserRole.DRIVER, true);
        Driver d = TestData.driver("dr1", u, true, DriverStatus.ONLINE);
        when(userRepository.findById("u1")).thenReturn(Optional.of(u));
        when(driverRepository.findByUserId("u1")).thenReturn(Optional.of(d));
        when(driverRepository.save(any(Driver.class))).thenAnswer(inv -> inv.getArgument(0));

        service.review("u1", admin, false, null);

        assertEquals(DriverStatus.OFFLINE, d.getStatus());
    }

    @Test
    void cannotApproveAUserWhoHasNotSubmittedPhotos() {
        User u = TestData.user("u1", UserRole.PASSENGER, false);
        when(userRepository.findById("u1")).thenReturn(Optional.of(u));
        assertThrows(BadRequestException.class, () -> service.review("u1", admin, true, null));
        assertFalse(u.isVerified());
    }

    @Test
    void adminCannotReviewOwnAccount() {
        when(userRepository.findById("admin1")).thenReturn(Optional.of(admin));
        assertThrows(ForbiddenException.class, () -> service.review("admin1", admin, true, null));
    }

    @Test
    void alreadyVerifiedUserCannotResubmitPhotos() {
        User verified = TestData.user("u1", UserRole.PASSENGER, true);
        MockMultipartFile photo = new MockMultipartFile("f", "a.jpg", "image/jpeg", new byte[]{1});
        assertThrows(ConflictException.class, () -> service.submit(verified, photo, photo));
    }

    @Test
    void halfVerifiedLegacyAccountMayResubmitAndIsNotAutoApproved() throws Exception {
        // is_verified = 1 but is_female_verified = 0: must NOT count as verified and
        // must be able to submit photos so an admin can review it properly.
        User legacy = TestData.userWithFlags("u1", UserRole.PASSENGER, true, false);
        MockMultipartFile photo = new MockMultipartFile("f", "a.jpg", "image/jpeg", new byte[]{1});

        User saved = service.submit(legacy, photo, photo);

        assertEquals(VerificationStatus.PENDING, saved.getVerificationStatus());
        assertFalse(saved.isVerified());
        assertFalse(saved.isFemaleVerified());
        assertFalse(saved.meetsVerificationRequirements());
    }

    @Test
    void approvingSetsBothFlagsSoTheAccountMeetsTheRequirements() {
        User u = pendingUser();
        service.review("u1", admin, true, null);
        assertTrue(u.meetsVerificationRequirements());
    }

    @Test
    void rejectingClearsBothFlags() {
        User u = TestData.userWithFlags("u1", UserRole.PASSENGER, true, true);
        when(userRepository.findById("u1")).thenReturn(Optional.of(u));
        service.review("u1", admin, false, "photos unclear");
        assertFalse(u.isVerified());
        assertFalse(u.isFemaleVerified());
        assertFalse(u.meetsVerificationRequirements());
    }

    @Test
    void usersCannotViewSomeoneElsesVerificationPhotos() {
        User stranger = TestData.user("u2", UserRole.PASSENGER, true);
        assertThrows(ForbiddenException.class, () -> service.loadPhoto(stranger, "u1", "selfie"));
    }
}
