package com.example.user_management.controller;

import com.example.user_management.dto.SosAlertRequest;
import com.example.user_management.entity.SosAlert;
import com.example.user_management.security.CurrentUser;
import com.example.user_management.service.SosAlertService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sos")
public class SosAlertController {

    private final SosAlertService sosAlertService;
    private final CurrentUser currentUser;

    public SosAlertController(SosAlertService sosAlertService, CurrentUser currentUser) {
        this.sosAlertService = sosAlertService;
        this.currentUser = currentUser;
    }

    @PreAuthorize("hasAnyRole('PASSENGER', 'DRIVER')")
    @PostMapping
    public ResponseEntity<SosAlert> createAlert(
            Authentication authentication,
            @RequestBody SosAlertRequest request) {

        SosAlert alert = sosAlertService.createAlert(
                currentUser.require(authentication),
                request.getUserId(),
                request.getRideId(),
                request.getLatitude(),
                request.getLongitude(),
                request.getNotes()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(alert);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/{alertId}")
    public ResponseEntity<SosAlert> getAlertById(
            @PathVariable String alertId) {

        return ResponseEntity.ok(
                sosAlertService.getAlertById(alertId)
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<SosAlert>> getAlertsByUser(
            @PathVariable String userId) {

        return ResponseEntity.ok(
                sosAlertService.getAlertsByUser(userId)
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/ride/{rideId}")
    public ResponseEntity<List<SosAlert>> getAlertsByRide(
            @PathVariable String rideId) {

        return ResponseEntity.ok(
                sosAlertService.getAlertsByRide(rideId)
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<SosAlert>> getAlertsByResolvedStatus(
            @RequestParam(defaultValue = "false") boolean resolved) {

        return ResponseEntity.ok(
                sosAlertService.getAlertsByResolvedStatus(resolved)
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{alertId}/resolve")
    public ResponseEntity<SosAlert> resolveAlert(
            @PathVariable String alertId,
            @RequestParam(required = false) String notes) {

        return ResponseEntity.ok(
                sosAlertService.resolveAlert(alertId, notes)
        );
    }
}