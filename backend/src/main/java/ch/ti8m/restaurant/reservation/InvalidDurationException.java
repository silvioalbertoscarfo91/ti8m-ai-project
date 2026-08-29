package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Thrown when the requested turn-time is not allowed for the chosen service period. */
public class InvalidDurationException extends CodedException {

    public InvalidDurationException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_DURATION", message);
    }
}
