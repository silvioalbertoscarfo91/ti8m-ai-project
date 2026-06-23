package ch.ti8m.restaurant.reservation;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.OffsetDateTime;

/**
 * Reservation request. Phone is validated by regex only for the MVP (libphonenumber deferred).
 * The party-size upper bound (&lt; 10) is enforced in the service so it can return the dedicated
 * PARTY_TOO_LARGE code rather than a generic validation error.
 */
public record CreateReservationRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank @Email String email,
        @NotBlank @Pattern(regexp = "^\\+[1-9]\\d{0,2}$") String phoneCountryCode,
        @NotBlank @Pattern(regexp = "^[0-9 ]{4,15}$") String phoneNumber,
        @Min(1) int partySize,
        @NotNull ServicePeriod service,
        @NotNull OffsetDateTime slotStart,
        int durationMinutes) {
}
