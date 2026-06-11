package com.garage.management.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;

public class CarReceptionRequest {
    @Data
    public static class CreateCustomer {
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        private String fullName;

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^[0-9]{10,11}$", message = "Số điện thoại không hợp lệ")
        private String phone;

        @Email(message = "Email không hợp lệ")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        private String email;

        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        private String address;
    }

    @Data
    public static class CreateCar {
        @NotBlank(message = "Biển số không được để trống")
        @Size(max = 20, message = "Biển số tối đa 20 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9.-]{5,20}$", message = "Biển số xe không hợp lệ")
        private String licensePlate;

        @NotNull(message = "Hiệu xe không được để trống")
        @Positive(message = "Hiệu xe không hợp lệ")
        private Long carBrandId;

        @Size(max = 100, message = "Dòng xe tối đa 100 ký tự")
        private String carModel;

        @Size(max = 50, message = "Màu xe tối đa 50 ký tự")
        private String carColor;

        @Min(value = 1900, message = "Năm sản xuất không hợp lệ")
        @Max(value = 2100, message = "Năm sản xuất không hợp lệ")
        private Integer yearMade;

        @NotNull(message = "Khách hàng không được để trống")
        @Positive(message = "Khách hàng không hợp lệ")
        private Long customerId;

        @Size(max = 1000, message = "Ghi chú tối đa 1000 ký tự")
        private String notes;
    }

    @Data
    public static class CreateReception {
        @NotNull(message = "Xe không được để trống")
        @Positive(message = "Xe không hợp lệ")
        private Long carId;

        @NotBlank(message = "Ngày tiếp nhận không được để trống")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "Ngày tiếp nhận phải có định dạng yyyy-MM-dd")
        private String receptionDate;

        @Size(max = 1000, message = "Triệu chứng tối đa 1000 ký tự")
        private String symptoms;
    }
}
