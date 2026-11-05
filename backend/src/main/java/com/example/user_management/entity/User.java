package com.example.user_management.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(unique = true)
    private String phone;

    @Column(nullable = false)
    private String fullName;

    @JsonIgnore
    @Column(nullable = false)
    private String hashedPassword;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role = UserRole.PASSENGER;

    @Column(nullable = false)
    private boolean isActive = true;

    @Column(nullable = false)
    private boolean isVerified = false;

    @Column(nullable = false)
    private boolean isFemaleVerified = false;

    // Set once the user uploads their documents via POST /api/users/me/verification.
    // Null until then. An admin manually reviews these before flipping isVerified -
    // there is no automated face-matching here, see VerificationController for why.
    // Name of the stored photo file (inside the private upload folder). Never sent to
    // clients as JSON - photos are only served through the authenticated
    // /api/users/{id}/verification/... endpoints.
    @JsonIgnore
    private String idDocumentUrl;

    @JsonIgnore
    private String selfieUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VerificationStatus verificationStatus = VerificationStatus.NOT_SUBMITTED;

    private LocalDateTime verificationSubmittedAt;

    private LocalDateTime verificationReviewedAt;

    // id of the ADMIN user who approved/rejected the submission
    private String verificationReviewedBy;

    private String verificationRejectionReason;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    @JsonIgnore
    public String getHashedPassword() {
        return hashedPassword;
    }

    public void setHashedPassword(String hashedPassword) {
        this.hashedPassword = hashedPassword;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public boolean isActive() {
        return isActive;
    }

    public void setActive(boolean active) {
        isActive = active;
    }

    public boolean isVerified() {
        return isVerified;
    }

    public void setVerified(boolean verified) {
        this.isVerified = verified;
    }

    /**
     * The ONE eligibility rule for using VERA as a rider or driver: an administrator
     * must have verified the identity (isVerified) AND confirmed the women-only
     * eligibility (isFemaleVerified). Every booking / go-online / accept-ride check
     * calls this method so the two flags can never be checked inconsistently.
     * (Deliberately not named getX/isX so it is not serialised into JSON responses.)
     */
    public boolean meetsVerificationRequirements() {
        return isVerified && isFemaleVerified;
    }

    public boolean isFemaleVerified() {
        return isFemaleVerified;
    }

    public void setFemaleVerified(boolean femaleVerified) {
        this.isFemaleVerified = femaleVerified;
    }

    @JsonIgnore
    public String getIdDocumentUrl() {
        return idDocumentUrl;
    }

    public void setIdDocumentUrl(String idDocumentUrl) {
        this.idDocumentUrl = idDocumentUrl;
    }

    @JsonIgnore
    public String getSelfieUrl() {
        return selfieUrl;
    }

    public void setSelfieUrl(String selfieUrl) {
        this.selfieUrl = selfieUrl;
    }

    public VerificationStatus getVerificationStatus() {
        return verificationStatus;
    }

    public void setVerificationStatus(VerificationStatus verificationStatus) {
        this.verificationStatus = verificationStatus;
    }

    public LocalDateTime getVerificationSubmittedAt() {
        return verificationSubmittedAt;
    }

    public void setVerificationSubmittedAt(LocalDateTime verificationSubmittedAt) {
        this.verificationSubmittedAt = verificationSubmittedAt;
    }

    public LocalDateTime getVerificationReviewedAt() {
        return verificationReviewedAt;
    }

    public void setVerificationReviewedAt(LocalDateTime verificationReviewedAt) {
        this.verificationReviewedAt = verificationReviewedAt;
    }

    public String getVerificationReviewedBy() {
        return verificationReviewedBy;
    }

    public void setVerificationReviewedBy(String verificationReviewedBy) {
        this.verificationReviewedBy = verificationReviewedBy;
    }

    public String getVerificationRejectionReason() {
        return verificationRejectionReason;
    }

    public void setVerificationRejectionReason(String verificationRejectionReason) {
        this.verificationRejectionReason = verificationRejectionReason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    @PreUpdate
    public void updateTimestamp() {
        this.updatedAt = LocalDateTime.now();
    }
}