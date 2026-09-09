package com.example.user_management.service;

import com.example.user_management.entity.Ride;
import com.example.user_management.entity.SosAlert;
import com.example.user_management.entity.User;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.repository.SosAlertRepository;
import com.example.user_management.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SosAlertService {

    private final SosAlertRepository sosAlertRepository;
    private final UserRepository userRepository;
    private final RideRepository rideRepository;

    public SosAlertService(
            SosAlertRepository sosAlertRepository,
            UserRepository userRepository,
            RideRepository rideRepository) {

        this.sosAlertRepository = sosAlertRepository;
        this.userRepository = userRepository;
        this.rideRepository = rideRepository;
    }

    public SosAlert createAlert(
            String userId,
            String rideId,
            Double latitude,
            Double longitude,
            String notes) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Ride ride = null;

        if (rideId != null && !rideId.isBlank()) {
            ride = rideRepository.findById(rideId)
                    .orElseThrow(() -> new RuntimeException("Ride not found"));

            if (!ride.getPassenger().getId().equals(userId)
                    && (ride.getDriver() == null
                    || !ride.getDriver().getUser().getId().equals(userId))) {

                throw new RuntimeException(
                        "User is not part of this ride"
                );
            }
        }

        SosAlert alert = new SosAlert();

        alert.setUser(user);
        alert.setRide(ride);
        alert.setLatitude(latitude);
        alert.setLongitude(longitude);
        alert.setResolved(false);
        alert.setNotes(notes);
        alert.setCreatedAt(LocalDateTime.now());

        return sosAlertRepository.save(alert);
    }

    public SosAlert getAlertById(String alertId) {

        return sosAlertRepository.findById(alertId)
                .orElseThrow(() -> new RuntimeException("SOS alert not found"));
    }

    public List<SosAlert> getAlertsByUser(String userId) {

        return sosAlertRepository.findByUserId(userId);
    }

    public List<SosAlert> getAlertsByRide(String rideId) {

        return sosAlertRepository.findByRideId(rideId);
    }

    public List<SosAlert> getAlertsByResolvedStatus(boolean resolved) {

        return sosAlertRepository.findByResolved(resolved);
    }

    public SosAlert resolveAlert(String alertId, String notes) {

        SosAlert alert = getAlertById(alertId);

        alert.setResolved(true);

        if (notes != null && !notes.isBlank()) {
            alert.setNotes(notes);
        }

        return sosAlertRepository.save(alert);
    }
}
