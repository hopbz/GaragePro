package com.garage.management.controller;

import com.garage.management.dto.request.CatalogRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.entity.CarBrand;
import com.garage.management.exception.AppException;
import com.garage.management.repository.CarBrandRepository;
import com.garage.management.repository.SystemConfigRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/car-brands")
@RequiredArgsConstructor
@Validated
@Tag(name = "Car Brands", description = "Quản lý hiệu xe - QĐ1")
public class CarBrandController {

    private final CarBrandRepository brandRepository;
    private final SystemConfigRepository configRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<Object>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(brandRepository.findByIsActiveTrue()));
    }

    @PostMapping
    @Operation(summary = "Thêm hiệu xe mới")
    public ResponseEntity<ApiResponse<Object>> create(
            @Valid @RequestBody CatalogRequest.CarBrandUpsert request) {
        int max = configRepository.findByConfigKey("MAX_CAR_BRANDS")
                .map(c -> Integer.parseInt(c.getConfigValue())).orElse(10);
        if (brandRepository.countByIsActiveTrue() >= max) {
            throw AppException.maxCarBrandsExceeded(max);
        }

        String name = normalizeName(request.getName());
        if (brandRepository.existsByName(name)) {
            throw AppException.conflict("Hiệu xe '" + name + "' đã tồn tại");
        }

        CarBrand brand = CarBrand.builder()
                .name(name)
                .country(trimToNull(request.getCountry()))
                .isActive(true)
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(brandRepository.save(brand)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Object>> update(
            @PathVariable @Positive(message = "Id hiệu xe không hợp lệ") Long id,
            @Valid @RequestBody CatalogRequest.CarBrandUpsert request) {
        CarBrand brand = brandRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Hiệu xe"));

        String name = normalizeName(request.getName());
        if (!Objects.equals(brand.getName(), name) && brandRepository.existsByName(name)) {
            throw AppException.conflict("Hiệu xe '" + name + "' đã tồn tại");
        }

        brand.setName(name);
        brand.setCountry(trimToNull(request.getCountry()));
        return ResponseEntity.ok(ApiResponse.success(brandRepository.save(brand)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<String>> delete(
            @PathVariable @Positive(message = "Id hiệu xe không hợp lệ") Long id) {
        CarBrand brand = brandRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Hiệu xe"));
        brand.setIsActive(false);
        brandRepository.save(brand);
        return ResponseEntity.ok(ApiResponse.success("Xóa thành công"));
    }

    private String normalizeName(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim().replaceAll("\\s+", " ");
        return trimmed.isBlank() ? null : trimmed;
    }
}
