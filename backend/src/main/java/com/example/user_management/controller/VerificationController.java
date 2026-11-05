package com.example.user_management.controller;

import com.example.user_management.dto.PendingVerificationResponse;
import com.example.user_management.entity.User;
import com.example.user_management.security.CurrentUser;
import com.example.user_management.service.VerificationService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

/**
 * Identity verification for VERA's women-only safety requirement.
 *
 * This only uploads, stores and lets an ADMIN review an ID photo and a selfie.
 * It does NOT run automated face matching or gender detection - an administrator
 * compares the photos by hand and approves or rejects. See VerificationService
 * for the exact rules.
 */
@RestController
@RequestMapping("/api/users")
public class VerificationController {

    private final VerificationService verificationService;
    private final CurrentUser currentUser;

    public VerificationController(VerificationService verificationService, CurrentUser currentUser) {
        this.verificationService = verificationService;
        this.currentUser = currentUser;
    }

    // Any logged-in user uploads their own photos. Status becomes PENDING.
    @PostMapping("/me/verification")
    public ResponseEntity<Map<String, String>> uploadVerification(
            Authentication authentication,
            @RequestParam("idDocument") MultipartFile idDocument,
            @RequestParam("selfie") MultipartFile selfie) throws IOException {

        User user = currentUser.require(authentication);
        User saved = verificationService.submit(user, idDocument, selfie);
        return ResponseEntity.ok(Map.of(
                "message", "Documents uploaded. An admin will review them shortly.",
                "verificationStatus", saved.getVerificationStatus().name()
        ));
    }

    // Admin review queue.
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/pending-verification")
    public List<PendingVerificationResponse> pendingVerification() {
        return verificationService.listPending();
    }

    // Admin decision. Optional "reason" is stored when rejecting.
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{userId}/verify")
    public ResponseEntity<Map<String, Object>> verifyUser(
            Authentication authentication,
            @PathVariable String userId,
            @RequestParam boolean approve,
            @RequestParam(required = false) String reason) {

        User admin = currentUser.require(authentication);
        User user = verificationService.review(userId, admin, approve, reason);
        return ResponseEntity.ok(Map.of(
                "userId", user.getId(),
                "verificationStatus", user.getVerificationStatus().name(),
                "isVerified", user.isVerified(),
                "isFemaleVerified", user.isFemaleVerified()
        ));
    }

    // Authenticated photo download: the owner or an ADMIN only. kind = id-document | selfie
    @GetMapping("/{userId}/verification/{kind}")
    public ResponseEntity<org.springframework.core.io.Resource> downloadDocument(
            Authentication authentication,
            @PathVariable String userId,
            @PathVariable String kind) {

        User actor = currentUser.require(authentication);
        VerificationService.PhotoFile photo = verificationService.loadPhoto(actor, userId, kind);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.getContentType()))
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .header("X-Content-Type-Options", "nosniff")
                .body(photo.getResource());
    }
}
