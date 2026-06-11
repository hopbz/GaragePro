package com.garage.management.controller;

import com.garage.management.dto.request.CarReceptionRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.CarReceptionService;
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
@RequestMapping("/cars")
@RequiredArgsConstructor
@Tag(name = "Car Management", description = "Quản lý xe")
public class CarController {

    private final CarReceptionService receptionService;

    @GetMapping
    @Operation(summary = "Danh sách xe (BM3)")
    public ResponseEntity<ApiResponse<Object>> getAll(
            @RequestParam(required = false) String keyword) {
        var cars = keyword != null && !keyword.isBlank()
                ? receptionService.searchCars(keyword)
                : receptionService.getAllCars();
        return ResponseEntity.ok(ApiResponse.success(cars));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Object>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getCarById(id)));
    }

    @PostMapping
    @Operation(summary = "Thêm xe mới (BM1)")
    public ResponseEntity<ApiResponse<Object>> create(
            @Valid @RequestBody CarReceptionRequest.CreateCar request) {
        var car = receptionService.createCar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(car));
    }

    @GetMapping("/debt-list")
    @Operation(summary = "Danh sách xe có tiền nợ (BM3)")
    public ResponseEntity<ApiResponse<Object>> getDebtList() {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getCarDebtList()));
    }
}
