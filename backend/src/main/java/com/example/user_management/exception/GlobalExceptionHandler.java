package com.example.user_management.exception;

import jakarta.servlet.ServletException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

/**
 * Every error is returned as JSON. The frontend reads the "message" field
 * (validation errors are returned as {field: message}).
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static ResponseEntity<Map<String, String>> body(HttpStatus status, String message) {
        Map<String, String> error = new HashMap<>();
        error.put("message", message);
        return ResponseEntity.status(status).body(error);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationErrors(
            MethodArgumentNotValidException exception) {
        Map<String, String> errors = new HashMap<>();
        exception.getBindingResult()
                .getFieldErrors()
                .forEach(error -> errors.put(error.getField(), error.getDefaultMessage()));
        // Also give the frontend a single readable "message".
        errors.putIfAbsent("message", errors.values().stream().findFirst().orElse("Invalid request"));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errors);
    }

    @ExceptionHandler(EmailAlreadyExistsException.class)
    public ResponseEntity<Map<String, String>> handleEmailAlreadyExists(
            EmailAlreadyExistsException exception) {
        return body(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(PhoneAlreadyExistsException.class)
    public ResponseEntity<Map<String, String>> handlePhoneAlreadyExists(
            PhoneAlreadyExistsException exception) {
        return body(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<Map<String, String>> handleInvalidCredentials(
            InvalidCredentialsException exception) {
        return body(HttpStatus.UNAUTHORIZED, exception.getMessage());
    }

    @ExceptionHandler({RideNotFoundException.class, NotFoundException.class})
    public ResponseEntity<Map<String, String>> handleNotFound(RuntimeException exception) {
        return body(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler({InvalidRideException.class, BadRequestException.class})
    public ResponseEntity<Map<String, String>> handleBadRequest(RuntimeException exception) {
        return body(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<Map<String, String>> handleConflict(ConflictException exception) {
        return body(HttpStatus.CONFLICT, exception.getMessage());
    }

    // Our own ownership / rule violations AND @PreAuthorize role failures -> 403
    // (without this, the catch-all below would turn them into a 500).
    @ExceptionHandler({ForbiddenException.class, AccessDeniedException.class})
    public ResponseEntity<Map<String, String>> handleForbidden(RuntimeException exception) {
        String message = exception instanceof ForbiddenException
                ? exception.getMessage()
                : "You do not have permission to do that.";
        return body(HttpStatus.FORBIDDEN, message);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, String>> handleAuthentication(AuthenticationException exception) {
        return body(HttpStatus.UNAUTHORIZED, "Please log in again.");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> handleTooLarge(MaxUploadSizeExceededException exception) {
        return body(HttpStatus.PAYLOAD_TOO_LARGE, "The uploaded file is too large (max 10 MB per photo).");
    }

    @ExceptionHandler({
            MissingServletRequestParameterException.class,
            MissingServletRequestPartException.class,
            MethodArgumentTypeMismatchException.class,
            HttpMessageNotReadableException.class
    })
    public ResponseEntity<Map<String, String>> handleMalformedRequest(Exception exception) {
        return body(HttpStatus.BAD_REQUEST, "The request is missing a required value or has an invalid value.");
    }

    // Other framework errors (unknown URL -> 404, wrong HTTP method -> 405, unsupported
    // media type -> 415 ...) keep the status Spring chose instead of becoming a 500.
    @ExceptionHandler(ServletException.class)
    public ResponseEntity<Map<String, String>> handleServletProblem(ServletException exception) {
        if (exception instanceof ErrorResponse) {
            HttpStatusCode status = ((ErrorResponse) exception).getStatusCode();
            Map<String, String> error = new HashMap<>();
            error.put("message", "The request could not be processed.");
            return ResponseEntity.status(status).body(error);
        }
        return body(HttpStatus.BAD_REQUEST, "The request could not be processed.");
    }

    // Anything unexpected: log it on the server, do not leak internals to the client.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleGeneralException(Exception exception) {
        exception.printStackTrace();
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong on the server. Please try again.");
    }
}
