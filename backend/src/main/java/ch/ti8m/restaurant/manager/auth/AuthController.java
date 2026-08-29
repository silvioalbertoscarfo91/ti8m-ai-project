package ch.ti8m.restaurant.manager.auth;

import ch.ti8m.restaurant.manager.security.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/manager/auth")
@Tag(name = "Manager Auth", description = "Staff authentication")
public class AuthController {

    private final StaffUserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            StaffUserRepository repository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate a staff member and issue a JWT")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        StaffUser user = repository
                .findByEmail(request.email())
                .filter(StaffUser::isActive)
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));
        String token = jwtService.issue(user.getEmail(), user.getRole().name());
        return new LoginResponse(token, user.getRole());
    }
}
