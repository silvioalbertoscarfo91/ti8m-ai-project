package ch.ti8m.restaurant.menu;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/menu")
@Tag(name = "Menu", description = "Guest menu browsing")
public class MenuController {

    private final DishRepository dishRepository;
    private final MenuMapper menuMapper;

    public MenuController(DishRepository dishRepository, MenuMapper menuMapper) {
        this.dishRepository = dishRepository;
        this.menuMapper = menuMapper;
    }

    @GetMapping
    @Operation(summary = "Returns the available menu items")
    public List<MenuItemDto> menu() {
        return menuMapper.toDtos(dishRepository.findByAvailableTrueOrderByCategoryAscNameAsc());
    }
}
