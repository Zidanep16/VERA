package com.example.user_management.repository;

import com.example.user_management.entity.Driver;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DriverRepository extends JpaRepository<Driver, String> {

    Optional<Driver> findByUserId(String userId);

    boolean existsByRegistrationNumber(String registrationNumber);

    boolean existsByLicenseNumber(String licenseNumber);
}
