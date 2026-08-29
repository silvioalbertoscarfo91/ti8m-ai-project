package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** No CONFIRMED reservation exists for the given table. */
public class NoActiveReservationException extends CodedException {
    public NoActiveReservationException(String message) {
        super(HttpStatus.NOT_FOUND, "NO_ACTIVE_RESERVATION", message);
    }
}
