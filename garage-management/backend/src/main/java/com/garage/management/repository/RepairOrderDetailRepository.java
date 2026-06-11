package com.garage.management.repository;

import com.garage.management.entity.RepairOrderDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RepairOrderDetailRepository extends JpaRepository<RepairOrderDetail, Long> {
    List<RepairOrderDetail> findByRepairOrderId(Long repairOrderId);

    @Query("SELECT d FROM RepairOrderDetail d WHERE d.sparePart.id = :partId")
    List<RepairOrderDetail> findBySparePartId(@Param("partId") Long partId);
}
