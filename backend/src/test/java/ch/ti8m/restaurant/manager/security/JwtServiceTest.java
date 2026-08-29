package ch.ti8m.restaurant.manager.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class JwtServiceTest {

    private static final String CUSTOM_SECRET = "0123456789abcdef0123456789abcdef-32-byte-secret";

    @Test
    void customSecretIssuesAndParsesATokenWithSubjectAndRole() {
        JwtService service = new JwtService(CUSTOM_SECRET, 28800, emptyProfiles());
        String token = service.issue("staff@restaurant.local", "STAFF");
        Claims claims = service.parse(token);
        assertThat(claims.getSubject()).isEqualTo("staff@restaurant.local");
        assertThat(claims.get("role", String.class)).isEqualTo("STAFF");
    }

    @Test
    void defaultSecretWithNoDevOrTestProfileFailsFast() {
        String defaultSecret = "dev-secret-change-me-please-32-bytes-minimum-length!!";
        assertThatThrownBy(() -> new JwtService(defaultSecret, 28800, emptyProfiles()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("MANAGER_JWT_SECRET must be set outside the dev/test profiles");
    }

    @Test
    void shortSecretFailsFastRegardlessOfProfile() {
        assertThatThrownBy(() -> new JwtService("short12345", 28800, devProfile()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("at least 32 bytes");
    }

    private static MockEnvironment emptyProfiles() {
        return new MockEnvironment();
    }

    private static MockEnvironment devProfile() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("dev");
        return env;
    }
}
