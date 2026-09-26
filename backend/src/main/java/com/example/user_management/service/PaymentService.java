package com.example.user_management.service;

import com.example.user_management.entity.Payment;
import com.example.user_management.entity.PaymentMethod;
import com.example.user_management.entity.Ride;
import com.example.user_management.entity.RideStatus;
import com.example.user_management.entity.User;
import com.example.user_management.repository.PaymentRepository;
import com.example.user_management.repository.RideRepository;
import com.example.user_management.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final RideRepository rideRepository;
    private final UserRepository userRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            RideRepository rideRepository,
            UserRepository userRepository) {

        this.paymentRepository = paymentRepository;
        this.rideRepository = rideRepository;
        this.userRepository = userRepository;
    }

    public Payment createPayment(
            String rideId,
            String passengerId,
            Double amount,
            PaymentMethod paymentMethod) {

        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));

        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new RuntimeException("Passenger not found"));

        if (!ride.getPassenger().getId().equals(passengerId)) {
            throw new RuntimeException("Passenger does not belong to this ride");
        }

        if (ride.getStatus() != RideStatus.COMPLETED) {
            throw new RuntimeException(
                    "Payment can only be created for a completed ride"
            );
        }

        if (paymentRepository.findByRideId(rideId).isPresent()) {
            throw new RuntimeException("Payment already exists for this ride");
        }

        Payment payment = new Payment();

        payment.setRide(ride);
        payment.setPassenger(passenger);
        payment.setAmount(
                amount != null ? amount : ride.getFinalPrice()
        );

        payment.setPaymentMethod(
                paymentMethod != null
                        ? paymentMethod
                        : PaymentMethod.CASH
        );

        payment.setStatus("SIMULATED");
        payment.setCreatedAt(LocalDateTime.now());

        return paymentRepository.save(payment);
    }

    public Payment getPaymentByRideId(String rideId) {

        return paymentRepository.findByRideId(rideId)
                .orElseThrow(() ->
                        new RuntimeException("Payment not found")
                );
    }
}