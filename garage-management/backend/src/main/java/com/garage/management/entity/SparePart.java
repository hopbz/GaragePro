package com.garage.management.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "spare_parts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SparePart extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 50)
    private String unit;

    @Column(name = "unit_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(name = "stock_qty")
    private Integer stockQty = 0;

    @Column(length = 100)
    private String category;

    @Column(name = "is_active")
    private Boolean isActive = true;
}
