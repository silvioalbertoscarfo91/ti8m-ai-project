package ch.ti8m.restaurant.manager.reservation;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Manager Reservations", description = "Reservation grid and walk-in finder")
public class ManagerReservationController {

    private final ManagerReservationService reservationService;
    private final TableAvailabilityService availabilityService;

    public ManagerReservationController(
            ManagerReservationService reservationService,
            TableAvailabilityService availabilityService) {
        this.reservationService = reservationService;
        this.availabilityService = availabilityService;
    }

    @GetMapping("/api/manager/reservations")
    @Operation(summary = "All tables paired with their reservations in the window")
    public List<ManagerReservationDto> reservations(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(pattern = "HH:mm") LocalTime from,
            @RequestParam(required = false) @DateTimeFormat(pattern = "HH:mm") LocalTime to) {
        return reservationService.getReservations(new ReservationFilter(date, from, to));
    }

    @GetMapping("/api/manager/tables/free")
    @Operation(summary = "Tables with free time gaps in the window (walk-in finder)")
    public List<FreeTableDto> freeTables(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(pattern = "HH:mm") LocalTime from,
            @RequestParam(required = false) @DateTimeFormat(pattern = "HH:mm") LocalTime to,
            @RequestParam(required = false) Integer partySize) {
        return availabilityService.findFreeTables(date, from, to, partySize);
    }
}
