package ch.ti8m.restaurant.manager.reservation;

import java.time.LocalTime;

public record TimeGapDto(LocalTime from, LocalTime to) {
}
