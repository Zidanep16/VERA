package com.example.user_management.service;

import com.example.user_management.exception.BadRequestException;
import com.example.user_management.exception.NotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VerificationStorageServiceTest {

    @TempDir
    Path tempDir;

    private static final byte[] PNG = {
            (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};

    @Test
    void rejectsFilesThatAreNotImages() {
        VerificationStorageService storage = new VerificationStorageService(tempDir.toString());
        MockMultipartFile text = new MockMultipartFile(
                "f", "id.jpg", "image/jpeg", "this is not an image".getBytes(StandardCharsets.UTF_8));
        assertThrows(BadRequestException.class, () -> storage.validate("ID document", text));
    }

    @Test
    void rejectsEmptyFiles() {
        VerificationStorageService storage = new VerificationStorageService(tempDir.toString());
        MockMultipartFile empty = new MockMultipartFile("f", "id.jpg", "image/jpeg", new byte[0]);
        assertThrows(BadRequestException.class, () -> storage.validate("selfie", empty));
    }

    @Test
    void storesAValidImageUnderAServerGeneratedName() throws IOException {
        VerificationStorageService storage = new VerificationStorageService(tempDir.toString());
        MockMultipartFile png = new MockMultipartFile("f", "../../evil.exe", "image/png", PNG);

        String stored = storage.store("user-1", "id", storage.validate("ID document", png));

        assertTrue(stored.startsWith("user-1-id-") && stored.endsWith(".png"), stored);
        assertDoesNotThrow(() -> storage.load(stored));
    }

    @Test
    void pathTraversalNamesAreNeverServed() {
        VerificationStorageService storage = new VerificationStorageService(tempDir.toString());
        assertThrows(NotFoundException.class, () -> storage.load("../../etc/passwd"));
        assertThrows(NotFoundException.class, () -> storage.load("..\\..\\secret.jpg"));
        assertThrows(NotFoundException.class, () -> storage.load("/uploads/verification/../x.jpg"));
    }
}
