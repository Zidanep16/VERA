package com.example.user_management.security;

import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Resolves the logged-in user from the JWT-authenticated request.
 *
 * The role used for ownership/authorization decisions comes from the DATABASE
 * (not only from the token), so a deactivated account or a role change takes
 * effect immediately instead of when the token expires.
 */
@Component
public class CurrentUser {

    private final UserRepository userRepository;

    public CurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User require(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ForbiddenException("You must be logged in.");
        }
        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ForbiddenException("Account not found."));
        if (!user.isActive()) {
            throw new ForbiddenException("This account is inactive.");
        }
        return user;
    }

    public static boolean isAdmin(User user) {
        return user != null && user.getRole() == UserRole.ADMIN;
    }
}
