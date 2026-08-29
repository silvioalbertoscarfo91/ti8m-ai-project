package ch.ti8m.restaurant.manager.reservation;

import ch.ti8m.restaurant.reservation.AvailabilityEngine;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;

/** Converts a (date, from, to) window in the business zone (Europe/Zurich) to an Instant range. */
public record TimeWindow(Instant from, Instant to) {

    public static TimeWindow of(LocalDate date, LocalTime from, LocalTime to) {
        Instant fromInstant = ZonedDateTime.of(date, from, AvailabilityEngine.ZONE).toInstant();
        Instant toInstant = ZonedDateTime.of(date, to, AvailabilityEngine.ZONE).toInstant();
        return new TimeWindow(fromInstant, toInstant);
    }
}
