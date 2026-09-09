package com.example.user_management.controller;

import com.example.user_management.dto.PaymentRequest;
import com.example.user_management.entity.Payment;
import com.example.user_management.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PreAuthorize("hasRole('PASSENGER')")
    @PostMapping
    public ResponseEntity<Payment> createPayment(
            @RequestBody PaymentRequest request) {

        Payment payment = paymentService.createPayment(
                request.getRideId(),
                request.getPassengerId(),
                request.getAmount(),
                request.getPaymentMethod()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(payment);
    }

    @GetMapping("/ride/{rideId}")
    public ResponseEntity<Payment> getPaymentByRideId(
            @PathVariable String rideId) {

        return ResponseEntity.ok(
                paymentService.getPaymentByRideId(rideId)
        );
    }
}