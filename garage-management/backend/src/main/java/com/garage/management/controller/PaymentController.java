package com.garage.management.controller;

import com.garage.management.dto.request.RepairOrderRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@Tag(name = "Payment", description = "Phiếu thu tiền - BM4, QĐ4")
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping
    public ResponseEntity<ApiResponse<Object>> getAll(
            @RequestParam(required = false) String keyword) {
        var payments = keyword != null && !keyword.isBlank()
                ? paymentService.searchPayments(keyword)
                : paymentService.getAllPayments();
        return ResponseEntity.ok(ApiResponse.success(payments));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<Object>> getByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getPaymentsByOrder(orderId)));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<ApiResponse<Object>> getByCustomer(@PathVariable Long customerId) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getPaymentsByCustomer(customerId)));
    }

    @PostMapping
    @Operation(summary = "Lập phiếu thu tiền (BM4 - QĐ4)")
    public ResponseEntity<ApiResponse<Object>> create(
            @Valid @RequestBody RepairOrderRequest.CreatePayment request,
            @AuthenticationPrincipal UserDetails userDetails) {
        var receipt = paymentService.createPayment(request, userDetails.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(receipt));
    }
}
