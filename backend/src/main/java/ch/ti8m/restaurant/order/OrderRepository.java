package ch.ti8m.restaurant.order;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<FoodOrder, Long> {

    Optional<FoodOrder> findByPublicId(UUID publicId);

    /**
     * Orders created within [from, to) whose status is in the given set, ordered FIFO by creation
     * time. The window is applied on {@code created_at}.
     */
    @Query(
            """
            select o from FoodOrder o
            where o.createdAt >= :from
              and o.createdAt < :to
              and o.status in :statuses
            order by o.createdAt asc
            """)
    List<FoodOrder> findInWindowByStatuses(
            @Param("from") Instant from,
            @Param("to") Instant to,
            @Param("statuses") Collection<OrderStatus> statuses);
}
