package com.garage.management.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "car_brands")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CarBrand extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(length = 100)
    private String country;

    @Column(name = "is_active")
    private Boolean isActive = true;
}
