package ch.ti8m.restaurant.manager.security;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

/** Helper that writes an RFC 9457-ish ProblemDetail body for security failures. */
final class ProblemJson {

    private ProblemJson() {}

    static void write(HttpServletResponse response, HttpStatus status, String code, String detail)
            throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String body = "{\"status\":%d,\"title\":\"%s\",\"detail\":\"%s\",\"code\":\"%s\"}"
                .formatted(status.value(), status.getReasonPhrase(), detail, code);
        response.getWriter().write(body);
    }
}
