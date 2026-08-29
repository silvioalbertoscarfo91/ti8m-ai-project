package ch.ti8m.restaurant.manager.auth;

public record LoginResponse(String token, StaffRole role) {
}
