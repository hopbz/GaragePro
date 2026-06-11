package com.garage.management.controller;

import com.garage.management.dto.request.CarReceptionRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.entity.Customer;
import com.garage.management.service.CarReceptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/customers")
@RequiredArgsConstructor
@Tag(name = "Customer Management", description = "Quản lý khách hàng")
public class CustomerController {

    private final CarReceptionService receptionService;

    @GetMapping
    @Operation(summary = "Danh sách khách hàng")
    public ResponseEntity<ApiResponse<List<Customer>>> getAll(
            @RequestParam(required = false) String keyword) {
        List<Customer> customers = keyword != null && !keyword.isBlank()
                ? receptionService.searchCustomers(keyword)
                : receptionService.getAllCustomers();
        return ResponseEntity.ok(ApiResponse.success(customers));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết khách hàng")
    public ResponseEntity<ApiResponse<Customer>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getCustomerById(id)));
    }

    @PostMapping
    @Operation(summary = "Thêm khách hàng mới")
    public ResponseEntity<ApiResponse<Customer>> create(
            @Valid @RequestBody CarReceptionRequest.CreateCustomer request) {
        Customer customer = receptionService.createCustomer(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(customer));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật khách hàng")
    public ResponseEntity<ApiResponse<Customer>> update(
            @PathVariable Long id,
            @Valid @RequestBody CarReceptionRequest.CreateCustomer request) {
        return ResponseEntity.ok(ApiResponse.success(receptionService.updateCustomer(id, request)));
    }

    @GetMapping("/debtors")
    @Operation(summary = "Danh sách khách hàng có nợ (BM3)")
    public ResponseEntity<ApiResponse<Object>> getDebtors() {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getCarDebtList()));
    }
}
