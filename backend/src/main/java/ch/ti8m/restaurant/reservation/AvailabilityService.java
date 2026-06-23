package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;

/** Loads tables + existing reservation windows and delegates the slot computation to the engine. */
@Service
public class AvailabilityService {

    private final RestaurantTableRepository tableRepository;
    private final ReservationWindowRepository windowRepository;
    private final AvailabilityEngine engine;

    public AvailabilityService(
            RestaurantTableRepository tableRepository,
            ReservationWindowRepository windowRepository,
            AvailabilityEngine engine) {
        this.tableRepository = tableRepository;
        this.windowRepository = windowRepository;
        this.engine = engine;
    }

    public List<AvailableSlot> availability(
            LocalDate date, ServicePeriod service, int partySize, int durationMinutes) {
        Instant now = Instant.now();
        List<RestaurantTable> tables = tableRepository.findAll();

        Instant dayStart = date.atStartOfDay(AvailabilityEngine.ZONE).toInstant();
        Instant dayEnd = date.plusDays(1).atStartOfDay(AvailabilityEngine.ZONE).toInstant();
        List<ReservationWindow> windows = windowRepository.findConfirmedOverlapping(dayStart, dayEnd);

        return engine.availableSlots(date, service, partySize, durationMinutes, windows, tables, now);
    }
}
