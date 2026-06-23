package ch.ti8m.restaurant.menu;

/** Public menu item shape. Field names are the BE↔FE contract for {@code GET /api/menu}. */
public record MenuItemDto(
        Long id,
        String name,
        String description,
        Category category,
        long priceCents,
        int vatRateBp,
        boolean available) {
}
