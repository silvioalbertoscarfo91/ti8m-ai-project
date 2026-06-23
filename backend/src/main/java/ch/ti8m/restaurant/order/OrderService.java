package ch.ti8m.restaurant.order;

import ch.ti8m.restaurant.common.NotFoundException;
import ch.ti8m.restaurant.menu.Dish;
import ch.ti8m.restaurant.menu.DishRepository;
import ch.ti8m.restaurant.order.CreateOrderRequest.OrderItemRequest;
import ch.ti8m.restaurant.reservation.Reservation;
import ch.ti8m.restaurant.reservation.ReservationRepository;
import ch.ti8m.restaurant.table.RestaurantTable;
import ch.ti8m.restaurant.table.RestaurantTableRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private final DishRepository dishRepository;
    private final RestaurantTableRepository tableRepository;
    private final ReservationRepository reservationRepository;
    private final OrderRepository orderRepository;
    private final PricingCalculator pricingCalculator;
    private final ReminderPolicy reminderPolicy;

    public OrderService(
            DishRepository dishRepository,
            RestaurantTableRepository tableRepository,
            ReservationRepository reservationRepository,
            OrderRepository orderRepository,
            PricingCalculator pricingCalculator,
            ReminderPolicy reminderPolicy) {
        this.dishRepository = dishRepository;
        this.tableRepository = tableRepository;
        this.reservationRepository = reservationRepository;
        this.orderRepository = orderRepository;
        this.pricingCalculator = pricingCalculator;
        this.reminderPolicy = reminderPolicy;
    }

    @Transactional
    public OrderDto place(CreateOrderRequest request) {
        if (request.items() == null || request.items().isEmpty()) {
            throw new EmptyOrderException("An order must contain at least one item");
        }

        RestaurantTable table = tableRepository
                .findById(request.tableId())
                .orElseThrow(() -> new NotFoundException("Table " + request.tableId() + " not found"));

        Reservation reservation = resolveReservation(request.reservationPublicId());

        // Merge duplicate dishIds, preserving first-seen order.
        Map<Long, Integer> quantityByDish = new LinkedHashMap<>();
        for (OrderItemRequest item : request.items()) {
            quantityByDish.merge(item.dishId(), item.quantity(), Integer::sum);
        }

        Map<Long, Dish> dishes = new LinkedHashMap<>();
        dishRepository.findAllById(quantityByDish.keySet()).forEach(d -> dishes.put(d.getId(), d));

        FoodOrder order = new FoodOrder();
        order.setPublicId(UUID.randomUUID());
        order.setTable(table);
        order.setReservation(reservation);
        order.setPartySize(request.partySize());
        order.setStatus("PLACED");
        order.setNotes(request.notes());

        long total = 0;
        long net = 0;
        long vat = 0;
        for (Map.Entry<Long, Integer> entry : quantityByDish.entrySet()) {
            Dish dish = dishes.get(entry.getKey());
            if (dish == null || !dish.isAvailable()) {
                throw new ItemUnavailableException("Dish " + entry.getKey() + " is not available");
            }
            int qty = entry.getValue();
            PricingCalculator.LineAmount amount =
                    pricingCalculator.priceLine(dish.getPriceCents(), qty, dish.getVatRateBp());
            total += amount.grossCents();
            net += amount.netCents();
            vat += amount.vatCents();

            OrderItem line = new OrderItem();
            line.setDish(dish);
            line.setQuantity(qty);
            line.setUnitPriceCents(dish.getPriceCents()); // price snapshot
            order.addItem(line);
        }
        order.setTotalCents(total);
        order.setNetCents(net);
        order.setVatCents(vat);

        FoodOrder saved = orderRepository.save(order);
        return toDto(saved, reminderFor(saved, Instant.now()));
    }

    @Transactional(readOnly = true)
    public OrderDto get(UUID publicId) {
        FoodOrder order = orderRepository
                .findByPublicId(publicId)
                .orElseThrow(() -> new NotFoundException("Order " + publicId + " not found"));
        return toDto(order, reminderFor(order, Instant.now()));
    }

    private Reservation resolveReservation(String reservationPublicId) {
        if (reservationPublicId == null || reservationPublicId.isBlank()) {
            return null;
        }
        UUID id = UUID.fromString(reservationPublicId);
        return reservationRepository
                .findByPublicId(id)
                .orElseThrow(() -> new NotFoundException("Reservation " + id + " not found"));
    }

    private String reminderFor(FoodOrder order, Instant now) {
        Reservation reservation = order.getReservation();
        if (reservation == null) {
            return null;
        }
        Instant end = reservation.getReservedAt().plusSeconds(reservation.getDurationMinutes() * 60L);
        return reminderPolicy.shouldRemind(end, now) ? ReminderPolicy.REMINDER_KEY : null;
    }

    private static OrderDto toDto(FoodOrder order, String reminder) {
        List<OrderLineDto> lines = order.getItems().stream()
                .map(item -> new OrderLineDto(
                        item.getDish().getId(),
                        item.getDish().getName(),
                        item.getQuantity(),
                        item.getUnitPriceCents(),
                        item.getUnitPriceCents() * item.getQuantity()))
                .toList();
        InvoicePreviewDto invoice =
                new InvoicePreviewDto(lines, order.getNetCents(), order.getVatCents(), order.getTotalCents());
        return new OrderDto(
                order.getId(),
                order.getPublicId().toString(),
                order.getStatus(),
                lines,
                order.getTotalCents(),
                order.getNetCents(),
                order.getVatCents(),
                reminder,
                invoice);
    }
}
