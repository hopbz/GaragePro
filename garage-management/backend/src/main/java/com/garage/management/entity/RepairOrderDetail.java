package com.garage.management.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "repair_order_details")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RepairOrderDetail {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "repair_order_id", nullable = false)
    private RepairOrder repairOrder;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "spare_part_id")
    private SparePart sparePart;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "labor_type_id")
    private LaborType laborType;

    @Column(nullable = false, length = 500)
    private String description;

    @Column
    private Integer quantity = 1;

    @Column(name = "unit_price", precision = 15, scale = 2)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(name = "labor_cost", precision = 15, scale = 2)
    private BigDecimal laborCost = BigDecimal.ZERO;

    @Column(name = "total_amount", precision = 15, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "reserved_qty")
    private Integer reservedQty = 0;

    @Column(name = "inventory_committed")
    private Boolean inventoryCommitted = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
