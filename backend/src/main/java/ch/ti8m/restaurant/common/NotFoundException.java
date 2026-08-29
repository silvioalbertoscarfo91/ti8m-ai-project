package ch.ti8m.restaurant.common;

import org.springframework.http.HttpStatus;

/** Thrown when a resource looked up by its public handle does not exist. */
public class NotFoundException extends CodedException {

    public NotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, "NOT_FOUND", message);
    }
}
