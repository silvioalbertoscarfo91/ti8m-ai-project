package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.common.CodedException;
import org.springframework.http.HttpStatus;

/** Thrown when a party of 10 or more tries to book online (they must phone the restaurant). */
public class PartyTooLargeException extends CodedException {

    public PartyTooLargeException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "PARTY_TOO_LARGE", message);
    }
}
