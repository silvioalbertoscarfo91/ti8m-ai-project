package ch.ti8m.restaurant.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders/session")
@Tag(name = "Ordering session", description = "Open a dining session with table + code")
public class SessionController {

    private final OrderSessionService sessionService;

    public SessionController(OrderSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping
    @Operation(summary = "Validate table + 4-digit code and open an ordering session")
    public OrderSessionDto openSession(@Valid @RequestBody OpenSessionRequest request) {
        return sessionService.openSession(request);
    }
}
