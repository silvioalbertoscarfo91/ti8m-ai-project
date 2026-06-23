package ch.ti8m.restaurant.reservation;

import static org.assertj.core.api.Assertions.assertThat;

import ch.ti8m.restaurant.table.RestaurantTable;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class TableAssignerTest {

    private final TableAssigner assigner = new TableAssigner();

    private static RestaurantTable table(long id, int number, int capacity) {
        RestaurantTable t = new RestaurantTable();
        t.setId(id);
        t.setNumber(number);
        t.setCapacity(capacity);
        return t;
    }

    @Test
    void picksSmallestCapacityThatFits() {
        List<RestaurantTable> tables = List.of(table(1, 1, 2), table(2, 2, 4), table(3, 3, 6));
        assertThat(assigner.pickTable(tables, 3, Set.of()))
                .get()
                .extracting(RestaurantTable::getCapacity)
                .isEqualTo(4);
    }

    @Test
    void tieBreaksByLowestTableNumber() {
        List<RestaurantTable> tables = List.of(table(1, 7, 4), table(2, 5, 4));
        assertThat(assigner.pickTable(tables, 4, Set.of()))
                .get()
                .extracting(RestaurantTable::getNumber)
                .isEqualTo(5);
    }

    @Test
    void returnsEmptyWhenNoTableFitsTheParty() {
        List<RestaurantTable> tables = List.of(table(1, 1, 2), table(2, 11, 9));
        assertThat(assigner.pickTable(tables, 10, Set.of())).isEmpty();
    }

    @Test
    void skipsOccupiedTablesAndPicksNextFit() {
        List<RestaurantTable> tables = List.of(table(1, 5, 4), table(2, 7, 4));
        assertThat(assigner.pickTable(tables, 4, Set.of(1L)))
                .get()
                .extracting(RestaurantTable::getNumber)
                .isEqualTo(7);
    }
}
