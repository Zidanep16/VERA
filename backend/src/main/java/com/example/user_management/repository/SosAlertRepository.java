package com.example.user_management.repository;

import com.example.user_management.entity.SosAlert;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SosAlertRepository extends JpaRepository<SosAlert, String> {

    List<SosAlert> findByUserId(String userId);

    List<SosAlert> findByRideId(String rideId);

    List<SosAlert> findByResolved(boolean resolved);
}
