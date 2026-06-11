package com.garage.management.controller;

import com.garage.management.dto.request.SystemConfigRequest;
import com.garage.management.dto.response.ApiResponse;
import com.garage.management.service.SystemConfigService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/admin/configs")
@RequiredArgsConstructor
@Validated
@Tag(name = "System Config", description = "Cấu hình hệ thống - QĐ6")
public class SystemConfigController {

    private final SystemConfigService configService;

    @GetMapping
    @Operation(summary = "Xem tất cả cấu hình")
    public ResponseEntity<ApiResponse<Object>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(configService.getAllConfigs()));
    }

    @PutMapping("/{key}")
    @Operation(summary = "Cập nhật cấu hình (QĐ6)")
    public ResponseEntity<ApiResponse<Object>> update(
            @PathVariable String key,
            @Valid @RequestBody SystemConfigRequest.UpdateValue body,
            @AuthenticationPrincipal UserDetails userDetails) {
        var config = configService.updateConfig(key, body.getValue(), userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(config, "Cập nhật cấu hình thành công"));
    }

    @PutMapping("/batch")
    @Operation(summary = "Cập nhật nhiều cấu hình cùng lúc")
    public ResponseEntity<ApiResponse<String>> updateBatch(
            @RequestBody
            @NotEmpty(message = "Danh sách cấu hình không được để trống")
            Map<
                    @Pattern(regexp = "^[A-Z0-9_]+$", message = "Khóa cấu hình không hợp lệ") String,
                    @Pattern(regexp = "^[1-9][0-9]*$", message = "Giá trị cấu hình phải là số nguyên dương") String
                    > configs,
            @AuthenticationPrincipal UserDetails userDetails) {
        configService.updateConfigBatch(configs, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Cập nhật cấu hình thành công"));
    }
}
