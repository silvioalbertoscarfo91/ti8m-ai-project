package ch.ti8m.restaurant.manager.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

/** Issues and verifies HS256 JWTs for staff sessions. Subject = email, with a {@code role} claim. */
@Service
public class JwtService {

    private static final String DEV_DEFAULT_SECRET = "dev-secret-change-me-please-32-bytes-minimum-length!!";
    private static final int HS256_MIN_SECRET_BYTES = 32;

    private final SecretKey key;
    private final long expirySeconds;

    public JwtService(
            @Value("${manager.jwt.secret:dev-secret-change-me-please-32-bytes-minimum-length!!}") String secret,
            @Value("${manager.jwt.expiry-seconds:28800}") long expirySeconds,
            Environment environment) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < HS256_MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "MANAGER_JWT_SECRET must be at least 32 bytes for HS256 (got " + bytes.length + ")");
        }
        if (DEV_DEFAULT_SECRET.equals(secret)
                && !isDevOrTestProfile(environment.getActiveProfiles())) {
            throw new IllegalStateException("MANAGER_JWT_SECRET must be set outside the dev/test profiles");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.expirySeconds = expirySeconds;
    }

    private static boolean isDevOrTestProfile(String[] activeProfiles) {
        for (String profile : activeProfiles) {
            if ("dev".equals(profile) || "test".equals(profile)) {
                return true;
            }
        }
        return false;
    }

    public String issue(String email, String role) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(expirySeconds)))
                .signWith(key)
                .compact();
    }

    /** Parses and verifies the token, returning its claims. Throws on invalid/expired tokens. */
    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
