package com.example.user_management.service;

import com.example.user_management.entity.Payment;
import com.example.user_management.entity.PaymentMethod;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.User;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.ConflictException;
import com.example.user_management.exception.ForbiddenException;
import com.example.user_management.exception.NotFoundException;
import com.example.user_management.repository.PaymentRepository;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.security.CurrentUser;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Payments are SIMULATED in this project - a row is recorded with status
 * "SIMULATED"; no card or money is processed.
 */
@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final RideRepository rideRepository;

    public PaymentService(PaymentRepository paymentRepository, RideRepository rideRepository) {
        this.paymentRepository = paymentRepository;
        this.rideRepository = rideRepository;
    }

    // Only the passenger of a COMPLETED ride can record its payment.
    public Payment createPayment(
            User actor,
            String rideId,
            String requestedPassengerId,
            Double amount,
            PaymentMethod paymentMethod) {

        if (rideId == null) {
            throw new BadRequestException("Ride is required");
        }
        if (requestedPassengerId != null && !requestedPassengerId.equals(actor.getId())) {
            throw new ForbiddenException("You can only pay for your own rides.");
        }

        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));

        if (ride.getPassenger() == null || !ride.getPassenger().getId().equals(actor.getId())) {
            throw new ForbiddenException("Passenger does not belong to this ride");
        }
        if (ride.getStatus() != RideStatus.COMPLETED) {
            throw new BadRequestException("Payment can only be created for a completed ride");
        }
        if (paymentRepository.findByRideId(rideId).isPresent()) {
            throw new ConflictException("Payment already exists for this ride");
        }

        // The amount is taken from the ride on the server, not trusted from the client.
        Double serverAmount = ride.getFinalPrice() != null ? ride.getFinalPrice() : ride.getEstimatedPrice();

        Payment payment = new Payment();
        payment.setRide(ride);
        payment.setPassenger(actor);
        payment.setAmount(serverAmount != null ? serverAmount : amount);
        payment.setPaymentMethod(paymentMethod != null ? paymentMethod : PaymentMethod.CASH);
        payment.setStatus("SIMULATED");
        payment.setCreatedAt(LocalDateTime.now());

        return paymentRepository.save(payment);
    }

    // The ride's passenger, its driver, or an admin.
    public Payment getPaymentByRideId(String rideId, User actor) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));
        if (!CurrentUser.isAdmin(actor)) {
            boolean isPassenger = ride.getPassenger() != null
                    && ride.getPassenger().getId().equals(actor.getId());
            boolean isDriver = ride.getDriver() != null
                    && ride.getDriver().getUser().getId().equals(actor.getId());
            if (!isPassenger && !isDriver) {
                throw new ForbiddenException("You are not part of this ride.");
            }
        }
        return paymentRepository.findByRideId(rideId)
                .orElseThrow(() -> new NotFoundException("Payment not found"));
    }
}
