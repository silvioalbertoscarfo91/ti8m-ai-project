package ch.ti8m.restaurant.health;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
@Tag(name = "Health", description = "Liveness probe")
public class HealthController {

    @GetMapping
    @Operation(summary = "Returns UP when the application has started")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }
}
