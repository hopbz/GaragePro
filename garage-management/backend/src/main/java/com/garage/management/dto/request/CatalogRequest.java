package com.garage.management.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

public class CatalogRequest {

    @Data
    public static class CarBrandUpsert {
        @NotBlank(message = "Tên hiệu xe không được để trống")
        @Size(max = 100, message = "Tên hiệu xe tối đa 100 ký tự")
        private String name;

        @Size(max = 100, message = "Quốc gia tối đa 100 ký tự")
        private String country;
    }

    @Data
    public static class SparePartUpsert {
        @NotBlank(message = "Mã vật tư không được để trống")
        @Size(max = 50, message = "Mã vật tư tối đa 50 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Mã vật tư chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới")
        private String code;

        @NotBlank(message = "Tên vật tư không được để trống")
        @Size(max = 200, message = "Tên vật tư tối đa 200 ký tự")
        private String name;

        @Size(max = 50, message = "Đơn vị tối đa 50 ký tự")
        private String unit;

        @NotNull(message = "Đơn giá không được để trống")
        @DecimalMin(value = "0", message = "Đơn giá không được âm")
        private BigDecimal unitPrice;

        @PositiveOrZero(message = "Tồn kho không được âm")
        private Integer stockQty = 0;

        @Size(max = 100, message = "Phân loại tối đa 100 ký tự")
        private String category;
    }

    @Data
    public static class LaborTypeUpsert {
        @NotBlank(message = "Mã tiền công không được để trống")
        @Size(max = 50, message = "Mã tiền công tối đa 50 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Mã tiền công chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới")
        private String code;

        @NotBlank(message = "Tên loại tiền công không được để trống")
        @Size(max = 200, message = "Tên loại tiền công tối đa 200 ký tự")
        private String name;

        @NotNull(message = "Giá tiền công không được để trống")
        @DecimalMin(value = "0", message = "Giá tiền công không được âm")
        private BigDecimal price;

        @Size(max = 1000, message = "Mô tả tối đa 1000 ký tự")
        private String description;
    }
}
