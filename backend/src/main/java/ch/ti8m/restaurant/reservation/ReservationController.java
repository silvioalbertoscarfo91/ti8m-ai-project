package ch.ti8m.restaurant.reservation;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reservations")
@Tag(name = "Reservations", description = "Table reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a reservation (auto-assigns a table)")
    public ReservationDto create(@Valid @RequestBody CreateReservationRequest request) {
        return reservationService.create(request);
    }

    @GetMapping("/{publicId}")
    @Operation(summary = "Fetch a reservation by its public id")
    public ReservationDto get(@PathVariable UUID publicId) {
        return reservationService.get(publicId);
    }

    @GetMapping(value = "/{publicId}/calendar.ics", produces = "text/calendar")
    @Operation(summary = "Download the reservation as an ICS calendar file")
    public org.springframework.http.ResponseEntity<String> calendar(@PathVariable UUID publicId) {
        String ics = reservationService.ics(publicId);
        return org.springframework.http.ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/calendar"))
                .header("Content-Disposition", "attachment; filename=\"reservation.ics\"")
                .body(ics);
    }
}
