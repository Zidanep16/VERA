package com.example.user_management.service;

import com.example.user_management.entity.Ride;
import com.example.user_management.entity.SosAlert;
import com.example.user_management.entity.User;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.exception.NotFoundException;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.repository.SosAlertRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Emergency SOS. Creating an alert deliberately does NOT depend on identity
 * verification or driver approval - anyone logged in as a passenger or driver
 * must be able to ask for help.
 */
@Service
public class SosAlertService {

    private final SosAlertRepository sosAlertRepository;
    private final RideRepository rideRepository;

    public SosAlertService(SosAlertRepository sosAlertRepository, RideRepository rideRepository) {
        this.sosAlertRepository = sosAlertRepository;
        this.rideRepository = rideRepository;
    }

    // The alert is ALWAYS recorded for the logged-in user (requestedUserId, if the
    // client sent one, must match - nobody can raise an alert as someone else).
    public SosAlert createAlert(
            User actor,
            String requestedUserId,
            String rideId,
            Double latitude,
            Double longitude,
            String notes) {

        if (requestedUserId != null && !requestedUserId.isBlank()
                && !requestedUserId.equals(actor.getId())) {
            throw new ForbiddenException("You can only send an SOS alert for your own account.");
        }
        if (latitude != null && (latitude < -90 || latitude > 90)) {
            throw new BadRequestException("Invalid latitude");
        }
        if (longitude != null && (longitude < -180 || longitude > 180)) {
            throw new BadRequestException("Invalid longitude");
        }

        Ride ride = null;
        if (rideId != null && !rideId.isBlank()) {
            ride = rideRepository.findById(rideId)
                    .orElseThrow(() -> new NotFoundException("Ride not found"));

            boolean isPassenger = ride.getPassenger() != null
                    && ride.getPassenger().getId().equals(actor.getId());
            boolean isDriver = ride.getDriver() != null
                    && ride.getDriver().getUser().getId().equals(actor.getId());
            if (!isPassenger && !isDriver) {
                throw new ForbiddenException("You are not part of this ride.");
            }
        }

        String cleanedNotes = notes;
        if (cleanedNotes != null && cleanedNotes.length() > 255) {
            cleanedNotes = cleanedNotes.substring(0, 255);
        }

        SosAlert alert = new SosAlert();
        alert.setUser(actor);
        alert.setRide(ride);
        alert.setLatitude(latitude);
        alert.setLongitude(longitude);
        alert.setResolved(false);
        alert.setNotes(cleanedNotes);
        alert.setCreatedAt(LocalDateTime.now());

        return sosAlertRepository.save(alert);
    }

    // ---- admin-only reads (controller enforces ADMIN) ----

    public SosAlert getAlertById(String alertId) {
        return sosAlertRepository.findById(alertId)
                .orElseThrow(() -> new NotFoundException("SOS alert not found"));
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
