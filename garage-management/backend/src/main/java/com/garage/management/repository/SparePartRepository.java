package com.garage.management.repository;

import com.garage.management.entity.SparePart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface SparePartRepository extends JpaRepository<SparePart, Long> {
    Optional<SparePart> findByCode(String code);
    boolean existsByCode(String code);
    List<SparePart> findByIsActiveTrue();
    List<SparePart> findByCategory(String category);
    long countByIsActiveTrue();

    @Query("SELECT s FROM SparePart s WHERE s.isActive = true AND " +
           "(LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(s.code) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(s.category, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(COALESCE(s.unit, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    List<SparePart> searchByKeyword(@Param("keyword") String keyword);

    @Query("SELECT s FROM SparePart s WHERE s.stockQty <= :threshold AND s.isActive = true")
    List<SparePart> findLowStock(@Param("threshold") Integer threshold);

    @Query("SELECT DISTINCT s.category FROM SparePart s WHERE s.isActive = true AND s.category IS NOT NULL")
    List<String> findAllCategories();
}
