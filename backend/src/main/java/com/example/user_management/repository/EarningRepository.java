package com.example.user_management.repository;

import com.example.user_management.entity.Earning;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EarningRepository extends JpaRepository<Earning, String> {

    List<Earning> findByDriverId(String driverId);

    Optional<Earning> findByRideId(String rideId);
}