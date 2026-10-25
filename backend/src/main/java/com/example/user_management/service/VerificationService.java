package com.example.user_management.service;

import com.example.user_management.dto.PendingVerificationResponse;
import com.example.user_management.entity.Driver;
import com.example.user_management.entity.DriverStatus;
import com.example.user_management.entity.User;
import com.example.user_management.entity.VerificationStatus;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ConflictException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.exception.NotFoundException;
import com.example.user_management.repository.DriverRepository;
import com.example.user_management.repository.UserRepository;
import com.example.user_management.security.CurrentUser;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;

/**
 * MANUAL identity verification workflow. There is NO automated face matching:
 * an administrator looks at the ID photo and the selfie and decides.
 *
 * Rules (documented in backend/README.md):
 *  - Submit: allowed when status is NOT_SUBMITTED, PENDING (replaces the waiting photos)
 *    or REJECTED. A fully verified account (is_verified AND is_female_verified) cannot re-submit (409).
 *    Submitting sets status PENDING and keeps is_verified = false.
 *    Photos that are replaced are deleted from disk.
 *  - Approve: only a PENDING submission -> VERIFIED, is_verified = true, is_female_verified = true.
 *  - Reject: a PENDING submission, or a previously VERIFIED account (revocation)
 *    -> REJECTED, is_verified = false, is_female_verified = false. An approved driver
 *    who is revoked is also forced OFFLINE. The rejected photos are KEPT (so the
 *    admin has an audit trail and the user sees the reason) until the user
 *    uploads new ones, at which point the old files are deleted.
 *  - An admin cannot review their own account.
 */
@Service
public class VerificationService {

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final VerificationStorageService storage;

    public VerificationService(UserRepository userRepository,
                               DriverRepository driverRepository,
                               VerificationStorageService storage) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
        this.storage = storage;
    }

    public User submit(User user, MultipartFile idDocument, MultipartFile selfie) throws IOException {
        // Fully verified = BOTH flags. A half-verified legacy record may re-submit so an admin can review it.
        if (user.meetsVerificationRequirements()) {
            throw new ConflictException("Your account is already verified.");
        }

        // Validate BOTH photos before writing anything.
        VerificationStorageService.ValidatedPhoto idPhoto = storage.validate("ID document", idDocument);
        VerificationStorageService.ValidatedPhoto selfiePhoto = storage.validate("selfie", selfie);

        String newId = null;
        String newSelfie = null;
        try {
            newId = storage.store(user.getId(), "id", idPhoto);
            newSelfie = storage.store(user.getId(), "selfie", selfiePhoto);

            String oldId = user.getIdDocumentUrl();
            String oldSelfie = user.getSelfieUrl();

            user.setIdDocumentUrl(newId);
            user.setSelfieUrl(newSelfie);
            user.setVerificationStatus(VerificationStatus.PENDING);
            user.setVerified(false);
            user.setFemaleVerified(false);
            user.setVerificationSubmittedAt(LocalDateTime.now());
            user.setVerificationReviewedAt(null);
            user.setVerificationReviewedBy(null);
            user.setVerificationRejectionReason(null);
            User saved = userRepository.save(user);

            // The old photos are no longer referenced - remove them.
            storage.deleteQuietly(oldId);
            storage.deleteQuietly(oldSelfie);
            return saved;
        } catch (IOException | RuntimeException e) {
            storage.deleteQuietly(newId);
            storage.deleteQuietly(newSelfie);
            throw e;
        }
    }

    public List<PendingVerificationResponse> listPending() {
        return userRepository
                .findByVerificationStatusOrderByVerificationSubmittedAtAsc(VerificationStatus.PENDING)
                .stream()
                .map(PendingVerificationResponse::from)
                .toList();
    }

    @Transactional
    public User review(String userId, User admin, boolean approve, String reason) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found."));

        if (target.getId().equals(admin.getId())) {
            throw new ForbiddenException("You cannot review your own verification.");
        }

        VerificationStatus current = target.getVerificationStatus();

        if (approve) {
            if (current == VerificationStatus.VERIFIED) {
                throw new ConflictException("This account is already verified.");
            }
            if (current != VerificationStatus.PENDING) {
                throw new BadRequestException("This user has no pending submission to approve.");
            }
            target.setVerificationStatus(VerificationStatus.VERIFIED);
            target.setVerified(true);
            // The administrator's manual check IS the women-only eligibility check.
            // It is a human decision, never an automated classification.
            target.setFemaleVerified(true);
            target.setVerificationRejectionReason(null);
        } else {
            if (current != VerificationStatus.PENDING && current != VerificationStatus.VERIFIED) {
                throw new BadRequestException("This user has no submission to reject.");
            }
            target.setVerificationStatus(VerificationStatus.REJECTED);
            target.setVerified(false);
            target.setFemaleVerified(false);
            String cleaned = reason == null ? null : reason.trim();
            if (cleaned != null && cleaned.length() > 255) {
                cleaned = cleaned.substring(0, 255);
            }
            target.setVerificationRejectionReason(cleaned == null || cleaned.isEmpty() ? null : cleaned);

            // A revoked account must not stay online as a driver.
            driverRepository.findByUserId(target.getId()).ifPresent(driver -> {
                if (driver.getStatus() == DriverStatus.ONLINE) {
                    driver.setStatus(DriverStatus.OFFLINE);
                    driverRepository.save(driver);
                }
            });
        }

        target.setVerificationReviewedAt(LocalDateTime.now());
        target.setVerificationReviewedBy(admin.getId());
        return userRepository.save(target);
    }

    /** Returns one stored photo. Only the owner or an administrator may read it. */
    public PhotoFile loadPhoto(User actor, String ownerId, String kind) {
        if (!CurrentUser.isAdmin(actor) && !actor.getId().equals(ownerId)) {
            throw new ForbiddenException("You are not allowed to view this document.");
        }
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new NotFoundException("User not found."));

        String stored;
        if ("id-document".equals(kind)) {
            stored = owner.getIdDocumentUrl();
        } else if ("selfie".equals(kind)) {
            stored = owner.getSelfieUrl();
        } else {
            throw new NotFoundException("Unknown document type.");
        }
        if (stored == null || stored.isBlank()) {
            throw new NotFoundException("No document has been uploaded.");
        }
        return new PhotoFile(storage.load(stored), storage.mediaTypeFor(stored).toString());
    }

    /** Resource + its content type, returned to the controller. */
    public static final class PhotoFile {
        private final Resource resource;
        private final String contentType;

        public PhotoFile(Resource resource, String contentType) {
            this.resource = resource;
            this.contentType = contentType;
        }

        public Resource getResource() { return resource; }
        public String getContentType() { return contentType; }
    }
}
