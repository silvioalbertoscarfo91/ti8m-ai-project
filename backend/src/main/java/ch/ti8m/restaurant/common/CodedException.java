package ch.ti8m.restaurant.common;

import org.springframework.http.HttpStatus;

/** Base for business rejections that map to an RFC 9457 problem with a machine code. */
public abstract class CodedException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected CodedException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
