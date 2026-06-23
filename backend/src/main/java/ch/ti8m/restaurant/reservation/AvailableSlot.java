package ch.ti8m.restaurant.reservation;

import java.time.Instant;

/** A bookable slot: its start instant and how many fitting tables are free for it. */
public record AvailableSlot(Instant slotStart, int availableTables) {
}
