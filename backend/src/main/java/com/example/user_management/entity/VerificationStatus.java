package com.example.user_management.entity;

/**
 * Where a user is in the MANUAL identity-verification workflow.
 *
 * NOT_SUBMITTED -> user has never uploaded an ID document + selfie
 * PENDING       -> photos uploaded, waiting for an administrator to review them
 * VERIFIED      -> an administrator approved the account
 * REJECTED      -> an administrator rejected the submission (user may upload new photos)
 *
 * Invariant kept by VerificationService: User.isVerified == (status == VERIFIED).
 */
public enum VerificationStatus {
    NOT_SUBMITTED,
    PENDING,
    VERIFIED,
    REJECTED
}
