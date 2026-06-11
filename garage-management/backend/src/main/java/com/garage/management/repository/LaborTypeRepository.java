package com.garage.management.repository;

import com.garage.management.entity.LaborType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface LaborTypeRepository extends JpaRepository<LaborType, Long> {
    Optional<LaborType> findByCode(String code);
    boolean existsByCode(String code);
    List<LaborType> findByIsActiveTrue();
    long countByIsActiveTrue();
}
