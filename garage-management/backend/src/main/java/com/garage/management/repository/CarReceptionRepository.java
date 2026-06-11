package com.garage.management.repository;

import com.garage.management.entity.CarReception;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface CarReceptionRepository extends JpaRepository<CarReception, Long> {
    long countByReceptionDate(LocalDate date);
    List<CarReception> findByReceptionDateOrderByCreatedAtDesc(LocalDate date);
    List<CarReception> findByCarIdOrderByCreatedAtDesc(Long carId);
    boolean existsByReceptionCode(String code);

    @Query("SELECT cr FROM CarReception cr WHERE cr.status NOT IN ('COMPLETED','DELIVERED','CANCELLED') ORDER BY cr.receptionDate DESC")
    List<CarReception> findActiveReceptions();

    @Query("SELECT cr FROM CarReception cr " +
           "JOIN cr.car c " +
           "JOIN c.customer cu " +
           "LEFT JOIN c.carBrand cb " +
           "WHERE " +
           "LOWER(cr.receptionCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(c.licensePlate) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(cu.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "cu.phone LIKE CONCAT('%', :keyword, '%') OR " +
           "LOWER(COALESCE(cb.name, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(cr.symptoms, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "ORDER BY cr.receptionDate DESC, cr.createdAt DESC")
    List<CarReception> searchReceptions(@Param("keyword") String keyword);

    @Query("SELECT cr FROM CarReception cr WHERE cr.receptionDate BETWEEN :startDate AND :endDate ORDER BY cr.receptionDate DESC")
    List<CarReception> findByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COUNT(cr) FROM CarReception cr WHERE cr.receptionDate = :date AND cr.status != 'CANCELLED'")
    long countActiveByDate(@Param("date") LocalDate date);

    @Query("SELECT COUNT(cr) > 0 FROM CarReception cr " +
           "WHERE cr.car.id = :carId AND cr.status NOT IN ('DELIVERED', 'CANCELLED')")
    boolean existsOpenReceptionByCarId(@Param("carId") Long carId);
}
