package com.example.user_management.dto;

import com.example.user_management.entity.User;

import java.time.LocalDateTime;

/**
 * One row of the admin review queue (GET /api/users/pending-verification).
 * idDocumentUrl / selfieUrl are API paths that return the image ONLY to an
 * authenticated administrator (or the owner) - they are not public file URLs.
 */
public class PendingVerificationResponse {

    private String id;
    private String fullName;
    private String email;
    private String role;
    private String verificationStatus;
    private LocalDateTime submittedAt;
    private String idDocumentUrl;
    private String selfieUrl;

    public PendingVerificationResponse() {
    }

    public static PendingVerificationResponse from(User user) {
        PendingVerificationResponse r = new PendingVerificationResponse();
        r.id = user.getId();
        r.fullName = user.getFullName();
        r.email = user.getEmail();
        r.role = user.getRole().name();
        r.verificationStatus = user.getVerificationStatus().name();
        r.submittedAt = user.getVerificationSubmittedAt();
        r.idDocumentUrl = "/api/users/" + user.getId() + "/verification/id-document";
        r.selfieUrl = "/api/users/" + user.getId() + "/verification/selfie";
        return r;
    }

    public String getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public String getVerificationStatus() { return verificationStatus; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public String getIdDocumentUrl() { return idDocumentUrl; }
    public String getSelfieUrl() { return selfieUrl; }
}
