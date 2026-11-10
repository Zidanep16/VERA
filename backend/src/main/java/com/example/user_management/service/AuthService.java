package com.example.user_management.service;

import com.example.user_management.dto.LoginRequest;
import com.example.user_management.dto.RegisterRequest;
import com.example.user_management.dto.UserResponse;
import com.example.user_management.entity.User;
import com.example.user_management.entity.UserRole;
import com.example.user_management.entity.VerificationStatus;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.EmailAlreadyExistsException;
import com.example.user_management.exception.InvalidCredentialsException;
import com.example.user_management.exception.PhoneAlreadyExistsException;
import com.example.user_management.repository.UserRepository;
import com.example.user_management.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // Passwords that pass the character rules but are still too easy to guess.
    // Same list as the sign-up page (frontend/login.js).
    private static final List<String> COMMON_PASSWORDS = List.of(
            "12345678", "123456789", "1234567890", "password", "password1",
            "password123", "qwerty123", "iloveyou", "admin123", "letmein1", "welcome1", "abc12345");

    /**
     * Rules that need more than an annotation on RegisterRequest:
     * a South African phone number (spaces, dashes and brackets allowed),
     * and a password that isn't one repeated character or a common password.
     */
    static void validateNewAccount(RegisterRequest request) {
        String digits = request.getPhone() == null ? "" : request.getPhone().replaceAll("[\\s()-]", "");
        if (!digits.matches("^(0\\d{9}|\\+27\\d{9})$")) {
            throw new BadRequestException("Please enter a valid South African phone number, e.g. 082 123 4567");
        }
        String password = request.getPassword() == null ? "" : request.getPassword();
        if (password.matches("^(.)\\1+$")) {
            throw new BadRequestException("Password can't be the same character repeated");
        }
        if (COMMON_PASSWORDS.contains(password.toLowerCase())) {
            throw new BadRequestException("That password is too common. Please choose another");
        }
    }

    public String register(RegisterRequest request) {

        validateNewAccount(request);

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(
                    "Email already registered"
            );
        }

        if (userRepository.existsByPhone(request.getPhone())) {
            throw new PhoneAlreadyExistsException(
                    "Phone number already registered"
            );
        }

        User user = new User();

        user.setFullName(request.getName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());

        String encryptedPassword =
                passwordEncoder.encode(request.getPassword());

        user.setHashedPassword(encryptedPassword);

        // Default to PASSENGER. Allow DRIVER so a driver can actually sign up.
        // ADMIN can never be self-assigned through registration.
        UserRole requestedRole = UserRole.PASSENGER;
        if (request.getRole() != null) {
            String roleValue = request.getRole().trim().toUpperCase();
            if (roleValue.equals("DRIVER")) {
                requestedRole = UserRole.DRIVER;
            }
        }

        user.setRole(requestedRole);
        user.setActive(true);
        user.setVerified(false);
        user.setFemaleVerified(false);
        user.setVerificationStatus(VerificationStatus.NOT_SUBMITTED);

        userRepository.save(user);

        return "User registered successfully";
    }

    public String login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new InvalidCredentialsException(
                                "Invalid email or password"
                        )
                );

        if (!user.isActive()) {
            throw new InvalidCredentialsException(
                    "User account is inactive"
            );
        }

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getHashedPassword())) {

            throw new InvalidCredentialsException(
                    "Invalid email or password"
            );
        }

        return jwtService.generateToken(
                user.getEmail(),
                user.getRole().name()
        );
    }

    public UserResponse getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new InvalidCredentialsException("User not found")
                );
        return UserResponse.from(user);
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(UserResponse::from)
                .toList();
    }
}
