package ch.ti8m.restaurant.manager.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/manager/orders")
@Tag(name = "Manager Orders", description = "Order list and status changes")
public class ManagerOrderController {

    private final ManagerOrderService orderService;
    private final OrderStatusService statusService;

    public ManagerOrderController(
            ManagerOrderService orderService, OrderStatusService statusService) {
        this.orderService = orderService;
        this.statusService = statusService;
    }

    @GetMapping
    @Operation(summary = "Orders in the window, filtered by status (FIFO order)")
    public List<ManagerOrderDto> orders(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(pattern = "HH:mm") LocalTime from,
            @RequestParam(required = false) @DateTimeFormat(pattern = "HH:mm") LocalTime to,
            @RequestParam(required = false) String status) {
        return orderService.getOrders(
                new OrderFilter(date, from, to, OrderStatusFilter.parse(status)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Change an order status (guarded by the lifecycle)")
    public OrderStatusDto changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request,
            Principal principal) {
        String changedBy = principal != null ? principal.getName() : "system";
        return statusService.changeStatus(id, request.status(), changedBy);
    }
}
