package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.table.RestaurantTable;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Computes bookable slots for a (date, service, partySize, duration) request. Pure logic with no
 * Spring context or DB access: callers pass in the tables and existing reservation windows.
 *
 * <p>Rules (all tunable via the constructor):
 * <ul>
 *   <li>slots are generated at the period granularity from the period start;
 *   <li>a slot is offered only if it finishes by the period end (when {@code requireFinishByClose});
 *   <li>a slot must start at least {@code leadMinutes} from now;
 *   <li>the requested date must be within {@code [today, today + horizonDays]} in the business zone;
 *   <li>a slot is offered only if at least one table with {@code capacity >= partySize} is free for
 *       the whole {@code [slotStart, slotStart + duration)} window.
 * </ul>
 */
@Component
public class AvailabilityEngine {

    /** Fixed business zone (Bern). */
    public static final ZoneId ZONE = ZoneId.of("Europe/Zurich");

    private final int leadMinutes;
    private final int horizonDays;
    private final boolean requireFinishByClose;

    public AvailabilityEngine() {
        this(5, 15, true);
    }

    public AvailabilityEngine(int leadMinutes, int horizonDays, boolean requireFinishByClose) {
        this.leadMinutes = leadMinutes;
        this.horizonDays = horizonDays;
        this.requireFinishByClose = requireFinishByClose;
    }

    public List<AvailableSlot> availableSlots(
            LocalDate date,
            ServicePeriod service,
            int partySize,
            int durationMinutes,
            List<ReservationWindow> existing,
            List<RestaurantTable> tables,
            Instant now) {

        if (!service.allows(durationMinutes)) {
            throw new InvalidDurationException(
                    "Duration " + durationMinutes + " min is not allowed for " + service);
        }

        if (isOutsideHorizon(date, now)) {
            return List.of();
        }

        ZonedDateTime periodEnd = ZonedDateTime.of(date, service.end(), ZONE);
        Instant earliestStart = now.plusSeconds(leadMinutes * 60L);

        List<AvailableSlot> slots = new ArrayList<>();
        ZonedDateTime slot = ZonedDateTime.of(date, service.start(), ZONE);
        while (true) {
            ZonedDateTime slotEnd = slot.plusMinutes(durationMinutes);
            if (requireFinishByClose && slotEnd.isAfter(periodEnd)) {
                break;
            }
            if (!requireFinishByClose && slot.isAfter(periodEnd)) {
                break;
            }

            Instant slotStart = slot.toInstant();
            if (!slotStart.isBefore(earliestStart)) {
                int free = countFreeTables(tables, partySize, existing, slotStart, slotEnd.toInstant());
                if (free > 0) {
                    slots.add(new AvailableSlot(slotStart, free));
                }
            }
            slot = slot.plusMinutes(service.granularityMinutes());
        }
        return slots;
    }

    private boolean isOutsideHorizon(LocalDate date, Instant now) {
        LocalDate today = now.atZone(ZONE).toLocalDate();
        return date.isBefore(today) || date.isAfter(today.plusDays(horizonDays));
    }

    private static int countFreeTables(
            List<RestaurantTable> tables,
            int partySize,
            List<ReservationWindow> existing,
            Instant slotStart,
            Instant slotEnd) {
        int free = 0;
        for (RestaurantTable table : tables) {
            if (table.getCapacity() < partySize) {
                continue;
            }
            if (!isTableBusy(table.getId(), existing, slotStart, slotEnd)) {
                free++;
            }
        }
        return free;
    }

    private static boolean isTableBusy(
            Long tableId, List<ReservationWindow> existing, Instant slotStart, Instant slotEnd) {
        for (ReservationWindow window : existing) {
            if (window.tableId() == tableId && window.overlaps(slotStart, slotEnd)) {
                return true;
            }
        }
        return false;
    }
}
