package com.garage.management.service;

import com.garage.management.entity.SparePart;
import com.garage.management.exception.AppException;
import com.garage.management.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportService {

    private final RepairOrderRepository repairOrderRepository;
    private final SparePartRepository sparePartRepository;
    private final RepairOrderDetailRepository detailRepository;
    private final CarReceptionRepository receptionRepository;
    private final PaymentReceiptRepository paymentRepository;
    private final CarRepository carRepository;
    private final CustomerRepository customerRepository;

    // BM5.1: Doanh số theo hiệu xe trong tháng
    @Transactional(readOnly = true)
    public Map<String, Object> getMonthlyRevenue(int year, int month) {
        if (month < 1 || month > 12) throw AppException.badRequest("Tháng không hợp lệ (1-12)");

        List<Object[]> brandData = repairOrderRepository.getMonthlyRevenueByBrand(year, month);
        BigDecimal totalRevenue = repairOrderRepository.getTotalRevenueByMonth(year, month);
        if (totalRevenue == null) totalRevenue = BigDecimal.ZERO;

        List<Map<String, Object>> brands = new ArrayList<>();
        for (Object[] row : brandData) {
            Map<String, Object> item = new HashMap<>();
            item.put("carBrand", row[0]);
            item.put("repairCount", row[1]);
            BigDecimal revenue = row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO;
            item.put("revenue", revenue);

            // Tỉ lệ %
            double ratio = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                    ? revenue.divide(totalRevenue, 4, java.math.RoundingMode.HALF_UP)
                              .multiply(BigDecimal.valueOf(100)).doubleValue()
                    : 0.0;
            item.put("ratio", Math.round(ratio * 100.0) / 100.0);
            brands.add(item);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("year", year);
        result.put("month", month);
        result.put("totalRevenue", totalRevenue);
        result.put("brands", brands);
        return result;
    }

    // BM5.2: Báo cáo tồn kho vật tư trong tháng
    @Transactional(readOnly = true)
    public Map<String, Object> getMonthlyInventory(int year, int month) {
        if (month < 1 || month > 12) throw AppException.badRequest("Tháng không hợp lệ (1-12)");

        List<SparePart> parts = sparePartRepository.findByIsActiveTrue();
        List<Map<String, Object>> inventoryList = new ArrayList<>();

        for (SparePart part : parts) {
            // Calculate usage in month
            List<com.garage.management.entity.RepairOrderDetail> details =
                    detailRepository.findBySparePartId(part.getId());

            int usedInMonth = details.stream()
                    .filter(d -> {
                        var repairDate = d.getRepairOrder().getRepairDate();
                        return repairDate.getYear() == year && repairDate.getMonthValue() == month
                                && d.getRepairOrder().getStatus() == com.garage.management.entity.RepairOrder.OrderStatus.COMPLETED;
                    })
                    .mapToInt(com.garage.management.entity.RepairOrderDetail::getQuantity)
                    .sum();

            if (usedInMonth > 0 || part.getStockQty() > 0) {
                Map<String, Object> item = new HashMap<>();
                item.put("partId", part.getId());
                item.put("partCode", part.getCode());
                item.put("partName", part.getName());
                item.put("unit", part.getUnit());
                item.put("currentStock", part.getStockQty());
                item.put("usedInMonth", usedInMonth);
                item.put("openingStock", part.getStockQty() + usedInMonth); // tồn đầu = tồn cuối + phát sinh
                item.put("closingStock", part.getStockQty()); // tồn cuối
                inventoryList.add(item);
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("year", year);
        result.put("month", month);
        result.put("inventory", inventoryList);
        return result;
    }

    // Dashboard statistics
    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();

        // Today stats
        var today = java.time.LocalDate.now();
        stats.put("todayReceptions", receptionRepository.countActiveByDate(today));
        stats.put("activeReceptions", receptionRepository.findActiveReceptions().size());

        // Monthly revenue
        BigDecimal monthRevenue = repairOrderRepository.getTotalRevenueByMonth(today.getYear(), today.getMonthValue());
        stats.put("currentMonthRevenue", monthRevenue != null ? monthRevenue : BigDecimal.ZERO);

        // Debtors
        long debtorCount = customerRepository.findDebtors().size();
        stats.put("totalDebtors", debtorCount);

        // Low stock
        stats.put("lowStockParts", sparePartRepository.findLowStock(5).size());

        // Total stats
        stats.put("totalCustomers", customerRepository.count());
        stats.put("totalCars", carRepository.findByIsActiveTrue().size());
        stats.put("totalRepairs", repairOrderRepository.count());

        return stats;
    }
}
