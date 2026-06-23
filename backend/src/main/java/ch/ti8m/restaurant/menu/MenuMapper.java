package ch.ti8m.restaurant.menu;

import java.util.List;
import org.springframework.stereotype.Component;

/** Maps {@link Dish} entities to the public {@link MenuItemDto} shape. */
@Component
public class MenuMapper {

    public MenuItemDto toDto(Dish dish) {
        return new MenuItemDto(
                dish.getId(),
                dish.getName(),
                dish.getDescription(),
                dish.getCategory(),
                dish.getPriceCents(),
                dish.getVatRateBp(),
                dish.isAvailable());
    }

    public List<MenuItemDto> toDtos(List<Dish> dishes) {
        return dishes.stream().map(this::toDto).toList();
    }
}
