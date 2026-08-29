package ch.ti8m.restaurant.manager.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds a development MANAGER account on startup if absent, so the Manager App is usable out of the
 * box without a hardcoded BCrypt hash in SQL. The password is encoded with the application's
 * {@link PasswordEncoder}. Only active under the {@code dev} profile.
 */
@Component
@Profile("dev")
public class DevStaffSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevStaffSeeder.class);

    private static final String DEV_EMAIL = "manager@restaurant.local";

    private final StaffUserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final String devPassword;

    public DevStaffSeeder(
            StaffUserRepository repository,
            PasswordEncoder passwordEncoder,
            @Value("${manager.dev-seed.password}") String devPassword) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.devPassword = devPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repository.findByEmail(DEV_EMAIL).isPresent()) {
            return;
        }
        StaffUser user = new StaffUser();
        user.setEmail(DEV_EMAIL);
        user.setPasswordHash(passwordEncoder.encode(devPassword));
        user.setRole(StaffRole.MANAGER);
        user.setActive(true);
        repository.save(user);
        log.info("Seeded dev MANAGER account: email={}", DEV_EMAIL);
    }
}
