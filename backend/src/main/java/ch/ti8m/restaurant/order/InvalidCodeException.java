package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** A reservation exists for the table but the 4-digit code does not match. */
public class InvalidCodeException extends CodedException {
    public InvalidCodeException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_CODE", message);
    }
}
