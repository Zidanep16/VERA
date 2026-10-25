package com.example.user_management.controller;

import com.example.user_management.dto.PaymentRequest;
import com.example.user_management.entity.Payment;
import com.example.user_management.security.CurrentUser;
import com.example.user_management.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final CurrentUser currentUser;

    public PaymentController(PaymentService paymentService, CurrentUser currentUser) {
        this.paymentService = paymentService;
        this.currentUser = currentUser;
    }

    @PreAuthorize("hasRole('PASSENGER')")
    @PostMapping
    public ResponseEntity<Payment> createPayment(
            Authentication authentication,
            @RequestBody PaymentRequest request) {

        Payment payment = paymentService.createPayment(
                currentUser.require(authentication),
                request.getRideId(),
                request.getPassengerId(),
                request.getAmount(),
                request.getPaymentMethod()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(payment);
    }

    @GetMapping("/ride/{rideId}")
    public ResponseEntity<Payment> getPaymentByRideId(
            Authentication authentication,
            @PathVariable String rideId) {
        return ResponseEntity.ok(
                paymentService.getPaymentByRideId(rideId, currentUser.require(authentication)));
    }
}
