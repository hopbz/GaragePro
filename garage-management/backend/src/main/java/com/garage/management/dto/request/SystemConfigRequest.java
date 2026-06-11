package com.garage.management.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

public class SystemConfigRequest {

    @Data
    public static class UpdateValue {
        @NotBlank(message = "Giá trị cấu hình không được để trống")
        @Pattern(regexp = "^[1-9][0-9]*$", message = "Giá trị cấu hình phải là số nguyên dương")
        private String value;
    }
}
