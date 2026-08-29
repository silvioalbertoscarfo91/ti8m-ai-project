package ch.ti8m.restaurant.manager.reservation;

import java.util.List;

public record FreeTableDto(
        Long tableId, int tableNumber, int capacity, String area, List<TimeGapDto> freeGaps) {
}
