package ch.ti8m.restaurant.reservation;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reservations/availability")
@Tag(name = "Availability", description = "Reservation availability")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    @Operation(summary = "Returns bookable slots for a date, service period, party size and turn-time")
    public List<AvailabilitySlotDto> availability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam ServicePeriod service,
            @RequestParam int partySize,
            @RequestParam int durationMinutes) {
        return availabilityService.availability(date, service, partySize, durationMinutes).stream()
                .map(AvailabilitySlotDto::from)
                .toList();
    }
}
