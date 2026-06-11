package com.garage.management.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;

// ===== AUTH =====
public class AuthRequest {
    @Data
    public static class Login {
        @NotBlank(message = "Tên đăng nhập không được để trống")
        private String username;

        @NotBlank(message = "Mật khẩu không được để trống")
        private String password;
    }

    @Data
    public static class ChangePassword {
        @NotBlank
        private String currentPassword;

        @NotBlank
        @Size(min = 6, message = "Mật khẩu mới tối thiểu 6 ký tự")
        private String newPassword;
    }
}
