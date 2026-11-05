package com.example.user_management.repository;

import com.example.user_management.entity.User;
import com.example.user_management.entity.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByPhone(String phone);

    // Admin review queue: oldest submission first.
    List<User> findByVerificationStatusOrderByVerificationSubmittedAtAsc(
            VerificationStatus verificationStatus);
}
