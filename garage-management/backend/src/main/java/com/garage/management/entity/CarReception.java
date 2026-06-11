package com.garage.management.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "car_receptions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CarReception extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reception_code", nullable = false, unique = true, length = 20)
    private String receptionCode;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "car_id", nullable = false)
    private Car car;

    @Column(name = "reception_date", nullable = false)
    private LocalDate receptionDate;

    @Column(columnDefinition = "TEXT")
    private String symptoms;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private ReceptionStatus status = ReceptionStatus.WAITING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    @JsonIgnore
    private User createdBy;

    public enum ReceptionStatus {
        WAITING, IN_PROGRESS, COMPLETED, DELIVERED, CANCELLED
    }
}
