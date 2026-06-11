package com.garage.management.controller;

import com.garage.management.dto.request.RepairOrderRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.RepairOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/repair-orders")
@RequiredArgsConstructor
@Tag(name = "Repair Order", description = "Phiếu sửa chữa - BM2, QĐ2")
public class RepairOrderController {

    private final RepairOrderService repairOrderService;

    @GetMapping
    @Operation(summary = "Danh sách phiếu sửa chữa")
    public ResponseEntity<ApiResponse<Object>> getAll(
            @RequestParam(required = false) String keyword) {
        var orders = keyword != null && !keyword.isBlank()
                ? repairOrderService.searchOrders(keyword)
                : repairOrderService.getAllOrders();
        return ResponseEntity.ok(ApiResponse.success(orders));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết phiếu sửa chữa")
    public ResponseEntity<ApiResponse<Object>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(repairOrderService.getOrderById(id)));
    }

    @GetMapping("/{id}/details")
    @Operation(summary = "Chi tiết công việc trong phiếu")
    public ResponseEntity<ApiResponse<Object>> getDetails(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(repairOrderService.getOrderDetails(id)));
    }

    @PostMapping
    @Operation(summary = "Tạo phiếu sửa chữa mới (BM2)")
    public ResponseEntity<ApiResponse<Object>> create(
            @Valid @RequestBody RepairOrderRequest.CreateRepairOrder request,
            @AuthenticationPrincipal UserDetails userDetails) {
        var order = repairOrderService.createRepairOrder(request, userDetails.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(order));
    }

    @PostMapping("/{id}/details")
    @Operation(summary = "Thêm hạng mục vào phiếu sửa chữa")
    public ResponseEntity<ApiResponse<Object>> addDetail(
            @PathVariable Long id,
            @Valid @RequestBody RepairOrderRequest.DetailItem item) {
        return ResponseEntity.ok(ApiResponse.success(repairOrderService.addDetailItem(id, item)));
    }

    @DeleteMapping("/details/{detailId}")
    @Operation(summary = "Xóa hạng mục khỏi phiếu")
    public ResponseEntity<ApiResponse<String>> deleteDetail(@PathVariable Long detailId) {
        repairOrderService.deleteDetail(detailId);
        return ResponseEntity.ok(ApiResponse.success("Xóa thành công"));
    }

    @PatchMapping("/{id}/complete")
    @Operation(summary = "Hoàn thành phiếu sửa chữa")
    public ResponseEntity<ApiResponse<Object>> complete(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(repairOrderService.completeOrder(id)));
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Hủy phiếu sửa chữa")
    public ResponseEntity<ApiResponse<Object>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(repairOrderService.cancelOrder(id)));
    }
}
