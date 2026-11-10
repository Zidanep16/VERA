package com.example.user_management.service;

import com.example.user_management.dto.RegisterRequest;
import com.example.user_management.entity.User;
import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.EmailAlreadyExistsException;
import com.example.user_management.repository.UserRepository;
import com.example.user_management.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Sign-up rules that live in AuthService (phone format, common and repeated passwords). */
class AuthServiceRegisterTest {

    private UserRepository userRepository;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(any())).thenReturn("hashed");
        authService = new AuthService(userRepository, encoder, mock(JwtService.class));
    }

    private static RegisterRequest request(String phone, String password) {
        RegisterRequest r = new RegisterRequest();
        r.setName("Valkyrae Hartley");
        r.setEmail("valkyrae@example.com");
        r.setPhone(phone);
        r.setPassword(password);
        return r;
    }

    @Test
    void validSignUpIsSaved() {
        authService.register(request("082 555 0183", "VeraDemo@26"));
        verify(userRepository).save(any(User.class));
    }

    @Test
    void internationalFormatPhoneIsAccepted() {
        authService.register(request("+27 82 555 0183", "VeraDemo@26"));
        verify(userRepository).save(any(User.class));
    }

    @Test
    void shortPhoneIsRejected() {
        assertThrows(BadRequestException.class, () -> authService.register(request("082 555 018", "VeraDemo@26")));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void repeatedCharacterPasswordIsRejected() {
        assertThrows(BadRequestException.class, () -> authService.register(request("0825550183", "aaaaaaaa")));
    }

    @Test
    void commonPasswordIsRejected() {
        assertThrows(BadRequestException.class, () -> authService.register(request("0825550183", "Password1")));
    }

    @Test
    void duplicateEmailIsStillRejected() {
        when(userRepository.existsByEmail("valkyrae@example.com")).thenReturn(true);
        assertThrows(EmailAlreadyExistsException.class, () -> authService.register(request("0825550183", "VeraDemo@26")));
    }
}
