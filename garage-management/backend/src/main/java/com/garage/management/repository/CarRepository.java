package com.garage.management.repository;

import com.garage.management.entity.Car;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface CarRepository extends JpaRepository<Car, Long> {
    Optional<Car> findByLicensePlate(String licensePlate);
    boolean existsByLicensePlate(String licensePlate);
    List<Car> findByCustomerId(Long customerId);
    List<Car> findByIsActiveTrue();

    @Query("SELECT c FROM Car c WHERE c.isActive = true AND " +
           "(LOWER(c.licensePlate) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(c.customer.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "c.customer.phone LIKE CONCAT('%', :keyword, '%') OR " +
           "LOWER(c.carBrand.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(c.carModel, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(c.carColor, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    List<Car> searchCars(@Param("keyword") String keyword);

    @Query("SELECT c FROM Car c JOIN c.customer cu WHERE cu.totalDebt > 0 AND c.isActive = true")
    List<Car> findCarsWithDebt();
}
