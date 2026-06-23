package ch.ti8m.restaurant.order;

/** A confirmed order line: dish, quantity, snapshotted unit price and the line gross total. */
public record OrderLineDto(
        long dishId, String name, int quantity, long unitPriceCents, long lineTotalCents) {
}
