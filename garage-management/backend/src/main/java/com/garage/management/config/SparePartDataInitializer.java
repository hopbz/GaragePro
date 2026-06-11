package com.garage.management.config;

import com.garage.management.entity.LaborType;
import com.garage.management.entity.SparePart;
import com.garage.management.entity.SystemConfig;
import com.garage.management.repository.LaborTypeRepository;
import com.garage.management.repository.SparePartRepository;
import com.garage.management.repository.SystemConfigRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Re-seeds spare parts, labor types, and system config with correct UTF-8 Vietnamese text.
 * Fixes data corrupted by incorrect charset during schema.sql execution.
 */
@Component
@Order(10)
@RequiredArgsConstructor
@Slf4j
public class SparePartDataInitializer implements CommandLineRunner {

    private final SparePartRepository sparePartRepository;
    private final LaborTypeRepository laborTypeRepository;
    private final SystemConfigRepository systemConfigRepository;

    private record SparePartSeed(String code, String name, String unit,
                                  long unitPrice, int stockQty, String category) {}

    private record LaborTypeSeed(String code, String name, long price, String description) {}

    private static final List<SparePartSeed> SPARE_PARTS = List.of(
        new SparePartSeed("PT001", "Nhớt động cơ 5W-30",    "Lít",  120000, 100, "Dầu nhớt"),
        new SparePartSeed("PT002", "Lọc nhớt",              "Cái",   85000,  50, "Lọc"),
        new SparePartSeed("PT003", "Lọc gió động cơ",       "Cái",  120000,  40, "Lọc"),
        new SparePartSeed("PT004", "Má phanh trước",        "Bộ",   450000,  30, "Phanh"),
        new SparePartSeed("PT005", "Má phanh sau",          "Bộ",   380000,  30, "Phanh"),
        new SparePartSeed("PT006", "Bình ắc quy 45Ah",     "Cái", 1200000,  15, "Điện"),
        new SparePartSeed("PT007", "Bugi",                  "Cái",   95000,  80, "Động cơ"),
        new SparePartSeed("PT008", "Dây curoa",             "Cái",  280000,  25, "Động cơ"),
        new SparePartSeed("PT009", "Lọc nhiên liệu",        "Cái",   95000,  45, "Lọc"),
        new SparePartSeed("PT010", "Dầu phanh",             "Chai",  65000,  60, "Phanh"),
        new SparePartSeed("PT011", "Nước làm mát",          "Lít",   45000,  80, "Làm mát"),
        new SparePartSeed("PT012", "Bơm nước",              "Cái",  850000,  10, "Làm mát"),
        new SparePartSeed("PT013", "Vành xe 17 inch",       "Cái", 2500000,   8, "Lốp xe"),
        new SparePartSeed("PT014", "Lốp xe 205/55R16",      "Cái", 1800000,  20, "Lốp xe"),
        new SparePartSeed("PT015", "Đèn pha LED",           "Cái", 1500000,  12, "Điện"),
        new SparePartSeed("PT016", "Cảm biến oxy",          "Cái",  650000,  15, "Cảm biến"),
        new SparePartSeed("PT017", "Thanh nối lái",         "Cái",  750000,  10, "Lái xe"),
        new SparePartSeed("PT018", "Gioăng máy",            "Bộ",  1200000,   8, "Động cơ"),
        new SparePartSeed("PT019", "Bộ dây cu roa cam",     "Bộ",   850000,  15, "Động cơ"),
        new SparePartSeed("PT020", "Piston + xéc măng",     "Bộ",  3500000,   5, "Động cơ")
    );

    private static final List<LaborTypeSeed> LABOR_TYPES = List.of(
        new LaborTypeSeed("LB001", "Thay nhớt và lọc nhớt",           80000,  "Thay dầu nhớt động cơ và lọc nhớt"),
        new LaborTypeSeed("LB002", "Kiểm tra và điều chỉnh phanh",   150000,  "Kiểm tra, điều chỉnh hệ thống phanh"),
        new LaborTypeSeed("LB003", "Thay má phanh",                  200000,  "Thay thế má phanh trước/sau"),
        new LaborTypeSeed("LB004", "Kiểm tra hệ thống điện",         120000,  "Kiểm tra toàn bộ hệ thống điện"),
        new LaborTypeSeed("LB005", "Thay bình ắc quy",                50000,  "Tháo lắp bình ắc quy"),
        new LaborTypeSeed("LB006", "Cân chỉnh vô lăng",              250000,  "Cân chỉnh góc đặt bánh xe"),
        new LaborTypeSeed("LB007", "Vệ sinh kim phun",               300000,  "Tháo rửa vệ sinh kim phun nhiên liệu"),
        new LaborTypeSeed("LB008", "Thay dây curoa",                 150000,  "Thay dây curoa cam, dây kéo máy nổ"),
        new LaborTypeSeed("LB009", "Kiểm tra và nạp gas điều hòa",   350000,  "Kiểm tra rò rỉ, nạp gas điều hòa"),
        new LaborTypeSeed("LB010", "Thay lọc gió cabin",              50000,  "Thay thế lọc gió trong cabin"),
        new LaborTypeSeed("LB011", "Bảo dưỡng định kỳ 5.000km",     150000,  "Gói bảo dưỡng cơ bản"),
        new LaborTypeSeed("LB012", "Bảo dưỡng định kỳ 10.000km",    250000,  "Gói bảo dưỡng tiêu chuẩn"),
        new LaborTypeSeed("LB013", "Bảo dưỡng định kỳ 30.000km",    500000,  "Gói bảo dưỡng toàn diện"),
        new LaborTypeSeed("LB014", "Sửa điều hòa",                  400000,  "Sửa chữa hệ thống điều hòa không khí"),
        new LaborTypeSeed("LB015", "Thay lốp xe (1 bánh)",          100000,  "Tháo lắp và thay lốp mới")
    );

    private static final Map<String, String> SYSTEM_CONFIG_DESCRIPTIONS = Map.of(
        "MAX_CARS_PER_DAY", "Số xe sửa chữa tối đa trong ngày - QĐ1",
        "MAX_CAR_BRANDS",   "Số hiệu xe tối đa - QĐ1",
        "MAX_SPARE_PARTS",  "Số loại vật tư phụ tùng tối đa - QĐ2",
        "MAX_LABOR_TYPES",  "Số loại tiền công tối đa - QĐ2"
    );

    @Override
    @Transactional
    public void run(String... args) {
        fixSpareParts();
        fixLaborTypes();
        fixSystemConfigDescriptions();
    }

    private void fixSpareParts() {
        for (SparePartSeed seed : SPARE_PARTS) {
            SparePart part = sparePartRepository.findByCode(seed.code()).orElse(null);
            if (part == null) {
                sparePartRepository.save(SparePart.builder()
                    .code(seed.code())
                    .name(seed.name())
                    .unit(seed.unit())
                    .unitPrice(BigDecimal.valueOf(seed.unitPrice()))
                    .stockQty(seed.stockQty())
                    .category(seed.category())
                    .isActive(true)
                    .build());
            } else if (!seed.name().equals(part.getName())
                    || !seed.unit().equals(part.getUnit())
                    || !seed.category().equals(part.getCategory())) {
                part.setName(seed.name());
                part.setUnit(seed.unit());
                part.setCategory(seed.category());
                sparePartRepository.save(part);
                log.info("Fixed encoding for spare part: {}", seed.code());
            }
        }
    }

    private void fixLaborTypes() {
        for (LaborTypeSeed seed : LABOR_TYPES) {
            LaborType lt = laborTypeRepository.findByCode(seed.code()).orElse(null);
            if (lt == null) {
                laborTypeRepository.save(LaborType.builder()
                    .code(seed.code())
                    .name(seed.name())
                    .price(BigDecimal.valueOf(seed.price()))
                    .description(seed.description())
                    .isActive(true)
                    .build());
            } else if (!seed.name().equals(lt.getName())
                    || !seed.description().equals(lt.getDescription())) {
                lt.setName(seed.name());
                lt.setDescription(seed.description());
                laborTypeRepository.save(lt);
                log.info("Fixed encoding for labor type: {}", seed.code());
            }
        }
    }

    private void fixSystemConfigDescriptions() {
        SYSTEM_CONFIG_DESCRIPTIONS.forEach((key, desc) -> {
            systemConfigRepository.findByConfigKey(key).ifPresent(cfg -> {
                if (!desc.equals(cfg.getDescription())) {
                    cfg.setDescription(desc);
                    systemConfigRepository.save(cfg);
                    log.info("Fixed encoding for system config: {}", key);
                }
            });
        });
    }
}
