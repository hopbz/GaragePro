package com.garage.management.repository;

import com.garage.management.entity.PaymentReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface PaymentReceiptRepository extends JpaRepository<PaymentReceipt, Long> {
    List<PaymentReceipt> findByCustomerId(Long customerId);
    List<PaymentReceipt> findByRepairOrderId(Long repairOrderId);
    boolean existsByReceiptCode(String code);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM PaymentReceipt p WHERE p.repairOrder.id = :orderId")
    BigDecimal getTotalPaidByOrder(@Param("orderId") Long orderId);

    @Query("SELECT p FROM PaymentReceipt p WHERE p.paymentDate BETWEEN :start AND :end ORDER BY p.paymentDate DESC")
    List<PaymentReceipt> findByDateRange(@Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT p FROM PaymentReceipt p " +
           "JOIN p.customer c " +
           "JOIN p.repairOrder ro " +
           "WHERE " +
           "LOWER(p.receiptCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(c.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "c.phone LIKE CONCAT('%', :keyword, '%') OR " +
           "LOWER(ro.orderCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(p.notes, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "ORDER BY p.paymentDate DESC, p.createdAt DESC")
    List<PaymentReceipt> searchPayments(@Param("keyword") String keyword);
}
