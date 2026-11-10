package com.example.user_management.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertTrue;

/** Checks the sign-up rules on RegisterRequest (the same rules as the sign-up page). */
class RegisterRequestValidationTest {

    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        validator = Validation.buildDefaultValidatorFactory().getValidator();
    }

    private static RegisterRequest request(String name, String email, String phone, String password) {
        RegisterRequest r = new RegisterRequest();
        r.setName(name);
        r.setEmail(email);
        r.setPhone(phone);
        r.setPassword(password);
        return r;
    }

    private static boolean hasErrorOn(RegisterRequest r, String field) {
        Set<ConstraintViolation<RegisterRequest>> violations = validator.validate(r);
        return violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals(field));
    }

    @Test
    void validRequestPasses() {
        RegisterRequest r = request("Valkyrae Hartley", "valkyrae@example.com", "082 555 0183", "VeraDemo@26");
        assertTrue(validator.validate(r).isEmpty());
    }

    @Test
    void namesWithHyphensApostrophesAndAccentsPass() {
        assertTrue(validator.validate(request("Mary-Jane O'Neil", "m@example.com", "0825550183", "VeraDemo@26")).isEmpty());
        assertTrue(validator.validate(request("Zo\u00eb Nkosi", "z@example.com", "0825550183", "VeraDemo@26")).isEmpty());
    }

    @Test
    void nameTooShortFails() {
        assertTrue(hasErrorOn(request("A", "a@example.com", "0825550183", "VeraDemo@26"), "name"));
    }

    @Test
    void nameWithDigitsFails() {
        assertTrue(hasErrorOn(request("J0hn", "j@example.com", "0825550183", "VeraDemo@26"), "name"));
    }

    @Test
    void passwordShorterThan8Fails() {
        assertTrue(hasErrorOn(request("Valkyrae Hartley", "v@example.com", "0825550183", "Ab1!"), "password"));
    }

    @Test
    void passwordWithoutMixedCharactersFails() {
        assertTrue(hasErrorOn(request("Valkyrae Hartley", "v@example.com", "0825550183", "abcdefgh"), "password"));
        assertTrue(hasErrorOn(request("Valkyrae Hartley", "v@example.com", "0825550183", "Abcdefgh1"), "password"));
    }

    @Test
    void badEmailFails() {
        assertTrue(hasErrorOn(request("Valkyrae Hartley", "lerato@", "0825550183", "VeraDemo@26"), "email"));
    }
}
