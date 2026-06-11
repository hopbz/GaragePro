package com.garage.management.repository;

import com.garage.management.entity.CarBrand;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CarBrandRepository extends JpaRepository<CarBrand, Long> {
    List<CarBrand> findByIsActiveTrue();
    boolean existsByName(String name);
    long countByIsActiveTrue();
}
