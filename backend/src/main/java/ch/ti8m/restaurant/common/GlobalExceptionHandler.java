package ch.ti8m.restaurant.common;

import ch.ti8m.restaurant.order.EmptyOrderException;
import ch.ti8m.restaurant.order.ItemUnavailableException;
import ch.ti8m.restaurant.reservation.InvalidDurationException;
import ch.ti8m.restaurant.reservation.PartyTooLargeException;
import ch.ti8m.restaurant.reservation.SlotFullException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.MethodArgumentNotValidException;

/**
 * Maps domain exceptions to RFC 9457 Problem Details. Every business rejection carries a machine
 * {@code code} property that the frontend maps to a translation key. Extend this as later tasks add
 * their own coded exceptions.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(InvalidDurationException.class)
    public ProblemDetail handleInvalidDuration(InvalidDurationException ex) {
        return problem(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_DURATION", ex.getMessage());
    }

    @ExceptionHandler(PartyTooLargeException.class)
    public ProblemDetail handlePartyTooLarge(PartyTooLargeException ex) {
        return problem(HttpStatus.UNPROCESSABLE_ENTITY, "PARTY_TOO_LARGE", ex.getMessage());
    }

    @ExceptionHandler(SlotFullException.class)
    public ProblemDetail handleSlotFull(SlotFullException ex) {
        HttpStatus status = ex.isRacing() ? HttpStatus.CONFLICT : HttpStatus.UNPROCESSABLE_ENTITY;
        return problem(status, "SLOT_FULL", ex.getMessage());
    }

    @ExceptionHandler(ItemUnavailableException.class)
    public ProblemDetail handleItemUnavailable(ItemUnavailableException ex) {
        return problem(HttpStatus.UNPROCESSABLE_ENTITY, "ITEM_UNAVAILABLE", ex.getMessage());
    }

    @ExceptionHandler(EmptyOrderException.class)
    public ProblemDetail handleEmptyOrder(EmptyOrderException ex) {
        return problem(HttpStatus.UNPROCESSABLE_ENTITY, "EMPTY_ORDER", ex.getMessage());
    }

    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail handleNotFound(NotFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + " " + fe.getDefaultMessage())
                .findFirst()
                .orElse("Validation failed");
        return problem(HttpStatus.UNPROCESSABLE_ENTITY, "VALIDATION_ERROR", detail);
    }

    private static ProblemDetail problem(HttpStatus status, String code, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setProperty("code", code);
        return problem;
    }
}
