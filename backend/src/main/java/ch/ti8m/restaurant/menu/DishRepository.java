package ch.ti8m.restaurant.menu;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DishRepository extends JpaRepository<Dish, Long> {

    /** Available menu items, ordered by category then name for a stable response. */
    List<Dish> findByAvailableTrueOrderByCategoryAscNameAsc();
}
