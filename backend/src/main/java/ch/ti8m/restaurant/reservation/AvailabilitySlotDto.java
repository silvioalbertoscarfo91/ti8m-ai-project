package ch.ti8m.restaurant.reservation;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.OffsetDateTime;

/**
 * Availability slot response. {@code slotStart} is serialized as an ISO-8601 string with the
 * business-zone offset (e.g. {@code 2027-05-22T19:00:00+02:00}). The explicit pattern keeps the
 * value's own offset instead of normalizing to UTC.
 */
public record AvailabilitySlotDto(
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ssXXX")
                OffsetDateTime slotStart,
        int availableTables) {

    public static AvailabilitySlotDto from(AvailableSlot slot) {
        return new AvailabilitySlotDto(
                slot.slotStart().atZone(AvailabilityEngine.ZONE).toOffsetDateTime(),
                slot.availableTables());
    }
}
