package com.garage.management.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

public class RepairOrderRequest {

    @Data
    public static class CreateRepairOrder {
        @NotNull(message = "Phiếu tiếp nhận không được để trống")
        @Positive(message = "Phiếu tiếp nhận không hợp lệ")
        private Long receptionId;

        @NotBlank(message = "Ngày sửa chữa không được để trống")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "Ngày sửa chữa phải có định dạng yyyy-MM-dd")
        private String repairDate;

        @NotEmpty(message = "Phiếu sửa chữa cần ít nhất một hạng mục")
        @Valid
        private List<DetailItem> details;

        @DecimalMin(value = "0", message = "Giảm giá không được âm")
        private BigDecimal discount;

        @Size(max = 1000, message = "Ghi chú tối đa 1000 ký tự")
        private String notes;
    }

    @Data
    public static class DetailItem {
        @Positive(message = "Vật tư phụ tùng không hợp lệ")
        private Long sparePartId;

        @Positive(message = "Loại tiền công không hợp lệ")
        private Long laborTypeId;

        @Size(max = 500, message = "Nội dung tối đa 500 ký tự")
        private String description;

        @NotNull(message = "Số lượng không được để trống")
        @Min(value = 1, message = "Số lượng tối thiểu là 1")
        private Integer quantity = 1;

        @DecimalMin(value = "0", message = "Đơn giá không hợp lệ")
        private BigDecimal unitPrice = BigDecimal.ZERO;

        @DecimalMin(value = "0", message = "Tiền công không hợp lệ")
        private BigDecimal laborCost = BigDecimal.ZERO;
    }

    @Data
    public static class CreatePayment {
        @NotNull(message = "Phiếu sửa chữa không được để trống")
        @Positive(message = "Phiếu sửa chữa không hợp lệ")
        private Long repairOrderId;

        @NotNull(message = "Khách hàng không được để trống")
        @Positive(message = "Khách hàng không hợp lệ")
        private Long customerId;

        @NotBlank(message = "Ngày thu không được để trống")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "Ngày thu phải có định dạng yyyy-MM-dd")
        private String paymentDate;

        @NotNull(message = "Số tiền không được để trống")
        @DecimalMin(value = "0.01", message = "Số tiền phải lớn hơn 0")
        private BigDecimal amount;

        @Pattern(regexp = "^(CASH|TRANSFER|CARD)$", message = "Phương thức thanh toán không hợp lệ")
        private String paymentMethod = "CASH";

        @Size(max = 1000, message = "Ghi chú tối đa 1000 ký tự")
        private String notes;
    }
}
