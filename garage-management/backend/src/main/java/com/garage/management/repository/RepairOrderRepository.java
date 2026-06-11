package com.garage.management.repository;

import com.garage.management.entity.RepairOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface RepairOrderRepository extends JpaRepository<RepairOrder, Long> {
    Optional<RepairOrder> findByOrderCode(String orderCode);
    boolean existsByOrderCode(String code);
    List<RepairOrder> findByReceptionId(Long receptionId);
    Optional<RepairOrder> findTopByReceptionIdOrderByCreatedAtDesc(Long receptionId);

    @Query("SELECT ro FROM RepairOrder ro WHERE ro.repairDate BETWEEN :startDate AND :endDate ORDER BY ro.repairDate DESC")
    List<RepairOrder> findByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT cb.name, COUNT(ro.id), SUM(ro.finalAmount) " +
           "FROM RepairOrder ro " +
           "JOIN ro.reception rec JOIN rec.car c JOIN c.carBrand cb " +
           "WHERE ro.status = 'COMPLETED' " +
           "AND YEAR(ro.repairDate) = :year AND MONTH(ro.repairDate) = :month " +
           "GROUP BY cb.id, cb.name ORDER BY SUM(ro.finalAmount) DESC")
    List<Object[]> getMonthlyRevenueByBrand(@Param("year") int year, @Param("month") int month);

    @Query("SELECT COALESCE(SUM(ro.finalAmount), 0) FROM RepairOrder ro " +
           "WHERE ro.status = 'COMPLETED' AND YEAR(ro.repairDate) = :year AND MONTH(ro.repairDate) = :month")
    BigDecimal getTotalRevenueByMonth(@Param("year") int year, @Param("month") int month);

    @Query("SELECT ro FROM RepairOrder ro " +
           "JOIN ro.reception rec JOIN rec.car c JOIN c.customer cu " +
           "WHERE cu.id = :customerId ORDER BY ro.repairDate DESC")
    List<RepairOrder> findByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT ro FROM RepairOrder ro " +
           "JOIN ro.reception rec " +
           "JOIN rec.car c " +
           "JOIN c.customer cu " +
           "LEFT JOIN c.carBrand cb " +
           "WHERE " +
           "LOWER(ro.orderCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(c.licensePlate) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(cu.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "cu.phone LIKE CONCAT('%', :keyword, '%') OR " +
           "LOWER(COALESCE(cb.name, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(ro.notes, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "ORDER BY ro.repairDate DESC, ro.createdAt DESC")
    List<RepairOrder> searchOrders(@Param("keyword") String keyword);
}
