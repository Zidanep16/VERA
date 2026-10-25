package com.example.user_management;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Loads the full Spring context, which needs a running local MySQL database
 * and the DB_PASSWORD / JWT_SECRET settings (see backend/README.md).
 * It is therefore OPT-IN: set the environment variable VERA_DB_TESTS=true to run it.
 * The unit tests in this folder do NOT need a database.
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "VERA_DB_TESTS", matches = "true")
class UserManagementApplicationTests {

    @Test
    void contextLoads() {
    }
}
