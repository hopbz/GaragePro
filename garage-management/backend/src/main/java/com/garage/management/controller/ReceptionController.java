package com.garage.management.controller;

import com.garage.management.dto.request.CarReceptionRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.CarReceptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/receptions")
@RequiredArgsConstructor
@Tag(name = "Reception Management", description = "Quản lý tiếp nhận xe - BM1, QĐ1")
public class ReceptionController {

    private final CarReceptionService receptionService;

    @GetMapping
    @Operation(summary = "Danh sách phiếu tiếp nhận")
    public ResponseEntity<ApiResponse<Object>> getAll(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String keyword) {
        var list = date != null
                ? receptionService.getReceptionsByDate(date)
                : keyword != null && !keyword.isBlank()
                ? receptionService.searchReceptions(keyword)
                : receptionService.getAllReceptions();
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/active")
    @Operation(summary = "Xe đang trong xưởng")
    public ResponseEntity<ApiResponse<Object>> getActive() {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getActiveReceptions()));
    }

    @GetMapping("/today-stats")
    @Operation(summary = "Thống kê tiếp nhận hôm nay")
    public ResponseEntity<ApiResponse<Object>> getTodayStats() {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getTodayStats()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Object>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(receptionService.getReceptionById(id)));
    }

    @PostMapping
    @Operation(summary = "Tạo phiếu tiếp nhận xe (BM1 - QĐ1)")
    public ResponseEntity<ApiResponse<Object>> create(
            @Valid @RequestBody CarReceptionRequest.CreateReception request,
            @AuthenticationPrincipal UserDetails userDetails) {
        var reception = receptionService.createReception(request, userDetails.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(reception));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Cập nhật trạng thái tiếp nhận")
    public ResponseEntity<ApiResponse<Object>> updateStatus(
            @PathVariable Long id, @RequestParam String status) {
        return ResponseEntity.ok(ApiResponse.success(receptionService.updateReceptionStatus(id, status)));
    }
}
