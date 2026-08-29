package ch.ti8m.restaurant.reservation;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.OffsetDateTime;

/** Reservation confirmation shape for POST and GET. */
public record ReservationDto(
        Long reservationId,
        String publicId,
        String firstName,
        String lastName,
        String email,
        String phoneCountryCode,
        String phoneNumber,
        int partySize,
        ServicePeriod service,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ssXXX")
                OffsetDateTime slotStart,
        int durationMinutes,
        int tableNumber,
        String code,
        String status) {

    public static ReservationDto from(Reservation reservation) {
        return new ReservationDto(
                reservation.getId(),
                reservation.getPublicId().toString(),
                reservation.getFirstName(),
                reservation.getLastName(),
                reservation.getEmail(),
                reservation.getPhoneCountryCode(),
                reservation.getPhoneNumber(),
                reservation.getPartySize(),
                reservation.getServicePeriod(),
                reservation.getReservedAt().atZone(AvailabilityEngine.ZONE).toOffsetDateTime(),
                reservation.getDurationMinutes(),
                reservation.getTable().getNumber(),
                reservation.getCode(),
                reservation.getStatus());
    }
}
