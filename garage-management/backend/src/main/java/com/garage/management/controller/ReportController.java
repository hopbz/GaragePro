package com.garage.management.controller;

import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "Báo cáo thống kê - BM5.1, BM5.2")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/dashboard")
    @Operation(summary = "Thống kê tổng quan Dashboard")
    public ResponseEntity<ApiResponse<Object>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.success(reportService.getDashboardStats()));
    }

    @GetMapping("/monthly-revenue")
    @Operation(summary = "Doanh số theo hiệu xe trong tháng - BM5.1")
    public ResponseEntity<ApiResponse<Object>> getMonthlyRevenue(
            @RequestParam int year,
            @RequestParam int month) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getMonthlyRevenue(year, month)));
    }

    @GetMapping("/monthly-inventory")
    @Operation(summary = "Báo cáo tồn kho vật tư - BM5.2")
    public ResponseEntity<ApiResponse<Object>> getMonthlyInventory(
            @RequestParam int year,
            @RequestParam int month) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getMonthlyInventory(year, month)));
    }
}
