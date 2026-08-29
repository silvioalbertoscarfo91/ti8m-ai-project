package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** The code matches a reservation, but the current time is outside its active ordering window. */
public class ReservationExpiredException extends CodedException {
    public ReservationExpiredException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "RESERVATION_EXPIRED", message);
    }
}
