package ch.ti8m.restaurant.order;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.OffsetDateTime;

/** Opened ordering session. {@code validUntil} is the reservation end (slot end) with offset. */
public record OrderSessionDto(
        String reservationPublicId,
        int tableNumber,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ssXXX")
                OffsetDateTime validUntil) {
}
