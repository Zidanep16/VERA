package com.example.user_management.dto;

import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideType;

import java.time.LocalDateTime;

/**
 * What a DRIVER sees in the list of ride requests waiting to be accepted
 * (GET /api/rides/status/PENDING). It deliberately leaves out the passenger's
 * email and phone number - only the first name is shown until a driver
 * accepts the ride.
 */
public class PendingRideResponse {

    private String id;
    private String passengerFirstName;
    private String pickupAddress;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private String dropoffAddress;
    private Double dropoffLatitude;
    private Double dropoffLongitude;
    private RideType rideType;
    private LocalDateTime scheduledTime;
    private Double estimatedPrice;
    private Double distanceKm;
    private Double durationMinutes;
    private LocalDateTime createdAt;

    public static PendingRideResponse from(Ride ride) {
        PendingRideResponse r = new PendingRideResponse();
        r.id = ride.getId();
        String fullName = ride.getPassenger() != null ? ride.getPassenger().getFullName() : null;
        r.passengerFirstName = fullName == null ? null : fullName.trim().split("\\s+")[0];
        r.pickupAddress = ride.getPickupAddress();
        r.pickupLatitude = ride.getPickupLatitude();
        r.pickupLongitude = ride.getPickupLongitude();
        r.dropoffAddress = ride.getDropoffAddress();
        r.dropoffLatitude = ride.getDropoffLatitude();
        r.dropoffLongitude = ride.getDropoffLongitude();
        r.rideType = ride.getRideType();
        r.scheduledTime = ride.getScheduledTime();
        r.estimatedPrice = ride.getEstimatedPrice();
        r.distanceKm = ride.getDistanceKm();
        r.durationMinutes = ride.getDurationMinutes();
        r.createdAt = ride.getCreatedAt();
        return r;
    }

    public String getId() { return id; }
    public String getPassengerFirstName() { return passengerFirstName; }
    public String getPickupAddress() { return pickupAddress; }
    public Double getPickupLatitude() { return pickupLatitude; }
    public Double getPickupLongitude() { return pickupLongitude; }
    public String getDropoffAddress() { return dropoffAddress; }
    public Double getDropoffLatitude() { return dropoffLatitude; }
    public Double getDropoffLongitude() { return dropoffLongitude; }
    public RideType getRideType() { return rideType; }
    public LocalDateTime getScheduledTime() { return scheduledTime; }
    public Double getEstimatedPrice() { return estimatedPrice; }
    public Double getDistanceKm() { return distanceKm; }
    public Double getDurationMinutes() { return durationMinutes; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
