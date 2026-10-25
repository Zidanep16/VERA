package com.example.user_management.dto;

import com.example.user_management.entity.User;

public class UserResponse {

    private String id;
    private String fullName;
    private String email;
    private String role;
    // NOT_SUBMITTED | PENDING | VERIFIED | REJECTED  (see VerificationStatus)
    private String verificationStatus;
    private boolean verified;
    private String verificationRejectionReason;

    public UserResponse() {
    }

    public UserResponse(String id, String fullName, String email, String role) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.verificationStatus = "NOT_SUBMITTED";
    }

    public static UserResponse from(User user) {
        UserResponse r = new UserResponse(
                user.getId(), user.getFullName(), user.getEmail(), user.getRole().name());
        r.verificationStatus = user.getVerificationStatus().name();
        r.verified = user.meetsVerificationRequirements(); // both flags
        r.verificationRejectionReason = user.getVerificationRejectionReason();
        return r;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getVerificationStatus() {
        return verificationStatus;
    }

    public void setVerificationStatus(String verificationStatus) {
        this.verificationStatus = verificationStatus;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public String getVerificationRejectionReason() {
        return verificationRejectionReason;
    }

    public void setVerificationRejectionReason(String verificationRejectionReason) {
        this.verificationRejectionReason = verificationRejectionReason;
    }
}
