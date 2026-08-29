package ch.ti8m.restaurant.manager.reservation;

import com.fasterxml.jackson.annotation.JsonInclude;

/** One row per (table, reservation). {@code reservation} is null for an empty table in the window. */
public record ManagerReservationDto(
        Long tableId,
        int tableNumber,
        int capacity,
        String area,
        @JsonInclude(JsonInclude.Include.NON_NULL) ReservationDetailDto reservation) {
}
