package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Too many failed session-validation attempts for a table. */
public class RateLimitedException extends CodedException {
    public RateLimitedException(String message) {
        super(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED", message);
    }
}
