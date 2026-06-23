package ch.ti8m.restaurant.reservation;

import ch.ti8m.restaurant.table.RestaurantTable;
import java.util.Comparator;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Picks the table to give a party: the smallest-capacity table that fits the party and is not
 * already occupied, tie-broken by lowest table number. Pure logic — no Spring or DB access.
 */
@Component
public class TableAssigner {

    /**
     * @param tables all tables to consider
     * @param partySize the party to seat
     * @param occupiedTableIds ids of tables already taken for the relevant slot
     * @return the chosen table, or empty if none fits
     */
    public Optional<RestaurantTable> pickTable(
            Iterable<RestaurantTable> tables, int partySize, Set<Long> occupiedTableIds) {
        RestaurantTable best = null;
        for (RestaurantTable table : tables) {
            if (table.getCapacity() < partySize || occupiedTableIds.contains(table.getId())) {
                continue;
            }
            if (best == null || isBetter(table, best)) {
                best = table;
            }
        }
        return Optional.ofNullable(best);
    }

    private static final Comparator<RestaurantTable> ORDER =
            Comparator.comparingInt(RestaurantTable::getCapacity)
                    .thenComparingInt(RestaurantTable::getNumber);

    private static boolean isBetter(RestaurantTable candidate, RestaurantTable current) {
        return ORDER.compare(candidate, current) < 0;
    }
}
