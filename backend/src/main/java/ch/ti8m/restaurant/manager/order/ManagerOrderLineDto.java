package ch.ti8m.restaurant.manager.order;

public record ManagerOrderLineDto(
        String dishName, int quantity, long unitPriceCents, long lineTotalCents) {
}
