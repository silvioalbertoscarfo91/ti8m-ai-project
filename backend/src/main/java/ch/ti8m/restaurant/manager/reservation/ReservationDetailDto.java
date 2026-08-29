package ch.ti8m.restaurant.manager.reservation;

import java.time.OffsetDateTime;

public record ReservationDetailDto(
        Long id,
        String name,
        int partySize,
        String phone,
        String code,
        OffsetDateTime start,
        OffsetDateTime end,
        String status) {
}
