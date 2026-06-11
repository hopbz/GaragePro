package com.garage.management.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class AppException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public AppException(String message, HttpStatus status) {
        super(message);
        this.status = status;
        this.code = status.name();
    }

    public AppException(String message, HttpStatus status, String code) {
        super(message);
        this.status = status;
        this.code = code;
    }

    // Business rule exceptions
    public static AppException notFound(String resource) {
        return new AppException(resource + " không tồn tại", HttpStatus.NOT_FOUND);
    }

    public static AppException badRequest(String message) {
        return new AppException(message, HttpStatus.BAD_REQUEST);
    }

    public static AppException conflict(String message) {
        return new AppException(message, HttpStatus.CONFLICT);
    }

    public static AppException forbidden(String message) {
        return new AppException(message, HttpStatus.FORBIDDEN);
    }

    // QĐ1: Vượt quá số xe/ngày
    public static AppException maxCarsPerDayExceeded(int max) {
        return new AppException(
            "Đã đạt tối đa " + max + " xe tiếp nhận trong ngày hôm nay (QĐ1)",
            HttpStatus.BAD_REQUEST,
            "MAX_CARS_PER_DAY_EXCEEDED"
        );
    }

    // QĐ1: Vượt số hiệu xe
    public static AppException maxCarBrandsExceeded(int max) {
        return new AppException(
            "Đã đạt tối đa " + max + " hiệu xe trong hệ thống (QĐ1)",
            HttpStatus.BAD_REQUEST,
            "MAX_CAR_BRANDS_EXCEEDED"
        );
    }

    // QĐ2: Vượt số vật tư
    public static AppException maxSparePartsExceeded(int max) {
        return new AppException(
            "Đã đạt tối đa " + max + " loại vật tư phụ tùng (QĐ2)",
            HttpStatus.BAD_REQUEST,
            "MAX_SPARE_PARTS_EXCEEDED"
        );
    }

    // QĐ4: Số tiền thu vượt quá nợ
    public static AppException paymentExceedsDebt(double debt) {
        return new AppException(
            "Số tiền thu không được vượt quá số tiền nợ hiện tại: " + debt + " VNĐ (QĐ4)",
            HttpStatus.BAD_REQUEST,
            "PAYMENT_EXCEEDS_DEBT"
        );
    }
}
