package com.example.user_management.exception;

public class InvalidRideException extends RuntimeException {

    public InvalidRideException(String message) {
        super(message);
    }
}