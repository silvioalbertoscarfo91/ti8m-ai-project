package ch.ti8m.restaurant;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Base class for integration tests that need a real PostgreSQL instance.
 *
 * <p>Uses the singleton-container pattern: one Postgres is started once for the whole test JVM and
 * never stopped per class (Testcontainers' Ryuk reaps it at JVM exit). This avoids the
 * connection-refused failures you get when a per-class {@code @Container} is stopped while a cached
 * Spring context still holds a connection pool pointing at it. Reuse this for every DB-backed test.
 */
@SpringBootTest
public abstract class AbstractPostgresIT {

    protected static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }
}
