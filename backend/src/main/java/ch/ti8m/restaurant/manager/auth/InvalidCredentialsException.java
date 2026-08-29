package ch.ti8m.restaurant.manager.auth;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Raised on a failed login (unknown email, wrong password, or inactive account). Maps to HTTP 401. */
public class InvalidCredentialsException extends CodedException {

    public InvalidCredentialsException(String message) {
        super(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", message);
    }
}
