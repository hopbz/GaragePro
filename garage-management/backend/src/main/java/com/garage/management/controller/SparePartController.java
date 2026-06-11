package com.garage.management.controller;

import com.garage.management.dto.request.CatalogRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.SparePartService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/spare-parts")
@RequiredArgsConstructor
@Validated
@Tag(name = "Spare Parts", description = "Quản lý vật tư phụ tùng - QĐ2")
public class SparePartController {

    private final SparePartService sparePartService;

    @GetMapping
    @Operation(summary = "Danh sách vật tư phụ tùng")
    public ResponseEntity<ApiResponse<Object>> getAll(
            @RequestParam(required = false) String keyword) {
        var parts = keyword != null && !keyword.isBlank()
                ? sparePartService.searchParts(keyword)
                : sparePartService.getAllParts();
        return ResponseEntity.ok(ApiResponse.success(parts));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Object>> getById(
            @PathVariable @Positive(message = "Id vật tư không hợp lệ") Long id) {
        return ResponseEntity.ok(ApiResponse.success(sparePartService.getPartById(id)));
    }

    @PostMapping
    @Operation(summary = "Thêm vật tư phụ tùng")
    public ResponseEntity<ApiResponse<Object>> create(
            @Valid @RequestBody CatalogRequest.SparePartUpsert request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created(sparePartService.createPart(request)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật vật tư")
    public ResponseEntity<ApiResponse<Object>> update(
            @PathVariable @Positive(message = "Id vật tư không hợp lệ") Long id,
            @Valid @RequestBody CatalogRequest.SparePartUpsert request) {
        return ResponseEntity.ok(ApiResponse.success(sparePartService.updatePart(id, request)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa vật tư")
    public ResponseEntity<ApiResponse<String>> delete(
            @PathVariable @Positive(message = "Id vật tư không hợp lệ") Long id) {
        sparePartService.deletePart(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa thành công"));
    }

    @GetMapping("/low-stock")
    @Operation(summary = "Vật tư sắp hết")
    public ResponseEntity<ApiResponse<Object>> getLowStock(
            @RequestParam(defaultValue = "5") @Min(value = 0, message = "Ngưỡng tồn kho không được âm") int threshold) {
        return ResponseEntity.ok(ApiResponse.success(sparePartService.getLowStock(threshold)));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<Object>> getCategories() {
        return ResponseEntity.ok(ApiResponse.success(sparePartService.getCategories()));
    }

    @GetMapping("/labor-types")
    @Operation(summary = "Danh sách loại tiền công")
    public ResponseEntity<ApiResponse<Object>> getLaborTypes() {
        return ResponseEntity.ok(ApiResponse.success(sparePartService.getAllLaborTypes()));
    }

    @PostMapping("/labor-types")
    public ResponseEntity<ApiResponse<Object>> createLaborType(
            @Valid @RequestBody CatalogRequest.LaborTypeUpsert request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created(sparePartService.createLaborType(request)));
    }

    @PutMapping("/labor-types/{id}")
    public ResponseEntity<ApiResponse<Object>> updateLaborType(
            @PathVariable @Positive(message = "Id loại tiền công không hợp lệ") Long id,
            @Valid @RequestBody CatalogRequest.LaborTypeUpsert request) {
        return ResponseEntity.ok(ApiResponse.success(sparePartService.updateLaborType(id, request)));
    }
}
